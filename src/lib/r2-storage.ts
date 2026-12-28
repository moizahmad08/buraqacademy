import { createHash, createHmac, randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

const LOCAL_PRIVATE_DIR = path.join(process.cwd(), ".private-uploads");

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

function sha256Hex(data: Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeObjectKey(objectKey: string): string {
  return objectKey.split("/").map(encodeRfc3986).join("/");
}

function getSigningKey(
  secretAccessKey: string,
  dateStamp: string,
  region = "auto",
  service = "s3"
): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

function formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

/**
 * Generates a short-lived AWS Signature V4 presigned GET URL for a private R2 object.
 */
export function createR2SignedGetUrl(
  config: R2Config,
  objectKey: string,
  expiresInSeconds = 120,
  now = new Date()
): string {
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeRfc3986(config.bucketName)}/${encodeObjectKey(
    objectKey
  )}`;
  const { amzDate, dateStamp } = formatAmzDate(now);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;

  const queryParams: [string, string][] = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${config.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(Math.min(Math.max(expiresInSeconds, 30), 600))],
    ["X-Amz-SignedHeaders", "host"],
  ];
  queryParams.sort(([a], [b]) => a.localeCompare(b));

  const canonicalQueryString = queryParams
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const canonicalRequest = [
    "GET",
    canonicalUri,
    canonicalQueryString,
    `host:${host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(config.secretAccessKey, dateStamp);
  const signature = hmacSha256(signingKey, stringToSign).toString("hex");

  return `https://${host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
}

export function buildReceiptObjectKey(
  studentId: string,
  paymentId: string,
  extension: string
): string {
  const cleanExt = extension.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
  return `receipts/${studentId}/${paymentId}/${randomUUID()}.${cleanExt}`;
}

/**
 * Stores a private receipt file in Cloudflare R2 (when configured) or in a
 * non-public local `.private-uploads` directory for local development.
 */
export async function putPrivateReceiptObject(params: {
  objectKey: string;
  body: Uint8Array;
  contentType: string;
}): Promise<void> {
  const r2 = getR2Config();
  if (!r2) {
    const safePath = path.resolve(LOCAL_PRIVATE_DIR, params.objectKey);
    if (!safePath.startsWith(LOCAL_PRIVATE_DIR)) {
      throw new Error("Invalid object key path.");
    }
    await mkdir(path.dirname(safePath), { recursive: true });
    await writeFile(safePath, params.body);
    return;
  }

  const host = `${r2.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeRfc3986(r2.bucketName)}/${encodeObjectKey(
    params.objectKey
  )}`;
  const { amzDate, dateStamp } = formatAmzDate(new Date());
  const payloadHash = sha256Hex(params.body);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;

  const canonicalHeaders = [
    `content-type:${params.contentType}`,
    `host:${host}`,
    `x-amz-content-sha256:${payloadHash}`,
    `x-amz-date:${amzDate}`,
  ].join("\n");
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    `${canonicalHeaders}\n`,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(r2.secretAccessKey, dateStamp);
  const signature = hmacSha256(signingKey, stringToSign).toString("hex");
  const authorization = `AWS4-HMAC-SHA256 Credential=${r2.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: "PUT",
    headers: {
      "Content-Type": params.contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: Buffer.from(params.body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`R2 upload failed (${res.status}): ${text}`);
  }
}

/**
 * Retrieves a private receipt object for authorized Admin/Finance viewing.
 * Uses a short-lived signed R2 URL when R2 is configured, or reads from private local storage in dev.
 */
export async function getPrivateReceiptBytes(
  objectKey: string
): Promise<Buffer> {
  const r2 = getR2Config();
  if (!r2) {
    const safePath = path.resolve(LOCAL_PRIVATE_DIR, objectKey);
    if (!safePath.startsWith(LOCAL_PRIVATE_DIR)) {
      throw new Error("Invalid object key path.");
    }
    return readFile(safePath);
  }

  const signedUrl = createR2SignedGetUrl(r2, objectKey, 120);
  const res = await fetch(signedUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch private receipt from R2 (${res.status})`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
