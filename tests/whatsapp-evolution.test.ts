import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatWhatsAppNumber,
  sendWhatsAppMessage,
} from "@/lib/whatsapp";

describe("Evolution API WhatsApp integration", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("normalizes Pakistani and international phone numbers to digits-only E.164", () => {
    expect(formatWhatsAppNumber("+92 311 9428100")).toBe("923119428100");
    expect(formatWhatsAppNumber("0300-1234567")).toBe("923001234567");
    expect(formatWhatsAppNumber("3001234567")).toBe("923001234567");
    expect(formatWhatsAppNumber("00923306874242")).toBe("923306874242");
    expect(formatWhatsAppNumber("123")).toBeNull();
    expect(formatWhatsAppNumber(null)).toBeNull();
  });

  it("skips gracefully when Evolution API env vars are missing", async () => {
    delete process.env.EVOLUTION_API_URL;
    delete process.env.EVOLUTION_API_KEY;
    delete process.env.EVOLUTION_INSTANCE_NAME;

    const result = await sendWhatsAppMessage({
      to: "+923119428100",
      text: "Hello from Buraq Academy",
    });

    expect(result.sent).toBe(false);
    expect(result.skipped).toBe(true);
  });

  it("sends text via Evolution API /message/sendText/{instance} with apikey header", async () => {
    process.env.EVOLUTION_API_URL = "http://127.0.0.1:32768/";
    process.env.EVOLUTION_API_KEY = "test-api-key";
    process.env.EVOLUTION_INSTANCE_NAME = "linked";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      text: async () => JSON.stringify({ key: { id: "msg-1" } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendWhatsAppMessage({
      to: "0311-9428100",
      text: "Your payment is approved!",
    });

    expect(result.sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:32768/message/sendText/linked");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).apikey).toBe("test-api-key");
    expect(JSON.parse(String(init.body))).toEqual({
      number: "923119428100",
      text: "Your payment is approved!",
    });
  });
});
