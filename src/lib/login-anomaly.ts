import { randomBytes } from "crypto";

export interface LoginLogSnapshot {
  outcome: string;
  deviceType: string;
  ipAddress: string | null;
  approxLocation: string | null;
  createdAt: Date;
}

export interface AnomalyEvaluation {
  flagged: boolean;
  reasons: string[];
  summary: string | null;
}

const RAPID_SWITCH_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const FAR_LOCATION_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
const RAPID_SWITCH_THRESHOLD = 4;

/**
 * Extracts approximate location from trusted reverse-proxy / Cloudflare headers
 * without requiring an external paid GeoIP API call on login.
 */
export function extractApproxLocation(headers: Headers): string | null {
  const city =
    headers.get("cf-ipcity") ||
    headers.get("x-vercel-ip-city") ||
    headers.get("x-geo-city");
  const country =
    headers.get("cf-ipcountry") ||
    headers.get("x-vercel-ip-country") ||
    headers.get("x-geo-country");

  const cleanCity = city?.trim();
  const cleanCountry = country?.trim();

  if (cleanCity && cleanCountry) {
    return `${cleanCity}, ${cleanCountry}`;
  }
  if (cleanCountry) {
    return cleanCountry;
  }
  return null;
}

/**
 * Pure heuristic evaluator for suspicious account-sharing patterns.
 * Never auto-suspends or auto-penalizes; flags for human admin review.
 */
export function evaluateLoginAnomalies(
  recentLogs: LoginLogSnapshot[],
  current: LoginLogSnapshot
): AnomalyEvaluation {
  const reasons: string[] = [];
  const nowMs = current.createdAt.getTime();

  // 1. Conflicting login while an exam attempt is actively running
  if (current.outcome === "BLOCKED_ACTIVE_EXAM") {
    reasons.push("Conflicting login attempted while an exam is running");
  }

  // 2. Rapid session switching across multiple IPs or devices within 30 minutes
  const recentSuccesses = [
    ...recentLogs.filter(
      (log) =>
        log.outcome === "SUCCESS" &&
        nowMs - log.createdAt.getTime() <= RAPID_SWITCH_WINDOW_MS
    ),
    ...(current.outcome === "SUCCESS" ? [current] : []),
  ];

  const distinctIps = new Set(
    recentSuccesses.map((l) => l.ipAddress).filter(Boolean)
  );
  const distinctDevices = new Set(
    recentSuccesses.map((l) => l.deviceType).filter((d) => d && d !== "UNKNOWN")
  );

  if (
    recentSuccesses.length >= RAPID_SWITCH_THRESHOLD &&
    (distinctIps.size >= 2 || distinctDevices.size >= 2)
  ) {
    reasons.push(
      `${recentSuccesses.length} session switches across ${Math.max(
        distinctIps.size,
        distinctDevices.size
      )} devices/IPs within 30 minutes`
    );
  }

  // 3. Logins from far-apart approximate locations within 2 hours
  if (current.approxLocation && current.outcome === "SUCCESS") {
    const differentLocation = recentLogs.find(
      (log) =>
        log.outcome === "SUCCESS" &&
        log.approxLocation &&
        log.approxLocation.toLowerCase() !==
          current.approxLocation!.toLowerCase() &&
        nowMs - log.createdAt.getTime() <= FAR_LOCATION_WINDOW_MS
    );

    if (differentLocation?.approxLocation) {
      reasons.push(
        `Logins from different locations (${differentLocation.approxLocation} and ${current.approxLocation}) within 2 hours`
      );
    }
  }

  return {
    flagged: reasons.length > 0,
    reasons,
    summary: reasons.length > 0 ? reasons.join("; ") : null,
  };
}

/**
 * Generates a human-typable one-time temporary password for admin-assisted resets.
 */
export function generateTemporaryPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  let out = "Bq!";
  for (let i = 0; i < 9; i++) {
    out += alphabet[bytes[i]! % alphabet.length];
  }
  return out;
}
