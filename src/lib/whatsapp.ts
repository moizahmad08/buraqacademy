/**
 * Evolution API (WhatsApp) client for Buraq Academy notifications.
 * Reads credentials strictly from environment variables:
 * - EVOLUTION_API_URL (e.g. http://127.0.0.1:32768)
 * - EVOLUTION_API_KEY
 * - EVOLUTION_INSTANCE_NAME (e.g. linked)
 */

export interface WhatsAppSendResult {
  sent: boolean;
  skipped?: boolean;
  status?: number;
  error?: string;
}

export interface WhatsAppConnectionState {
  configured: boolean;
  instanceName: string | null;
  state: string;
  error?: string;
}

function getEvolutionConfig() {
  const apiUrl = process.env.EVOLUTION_API_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.EVOLUTION_API_KEY?.trim();
  const instanceName = process.env.EVOLUTION_INSTANCE_NAME?.trim();

  if (!apiUrl || !apiKey || !instanceName) {
    return null;
  }

  return { apiUrl, apiKey, instanceName };
}

export function isWhatsAppConfigured(): boolean {
  return getEvolutionConfig() !== null;
}

/**
 * Normalizes Pakistani or international phone numbers into the digits-only
 * format required by Evolution API (e.g. "+92 300 1234567" -> "923001234567",
 * "0300-1234567" -> "923001234567"). Returns null if invalid.
 */
export function formatWhatsAppNumber(rawPhone: string | null | undefined): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/[^\d]/g, "");
  if (!digits) return null;

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11 && digits[1] === "3") {
    // Pakistani mobile format 03XX-XXXXXXX -> 923XXXXXXXXX
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith("3")) {
    digits = `92${digits}`;
  }

  if (digits.length < 10 || digits.length > 15) {
    return null;
  }

  return digits;
}

/**
 * Sends a WhatsApp text message via Evolution API v2.
 * Fails gracefully (never throws) so notification issues never block core flows.
 */
export async function sendWhatsAppMessage(params: {
  to: string | null | undefined;
  text: string;
}): Promise<WhatsAppSendResult> {
  const config = getEvolutionConfig();
  const number = formatWhatsAppNumber(params.to);

  if (!number) {
    return { sent: false, skipped: true, error: "Invalid phone number." };
  }

  if (!config) {
    console.info(
      `[WhatsApp:DEV-LOG] To=${number} | Text="${params.text.slice(0, 120)}"`
    );
    return { sent: false, skipped: true, error: "Evolution API not configured." };
  }

  try {
    const endpoint = `${config.apiUrl}/message/sendText/${encodeURIComponent(
      config.instanceName
    )}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: config.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        number,
        text: params.text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error(
        `[WhatsApp] Evolution API returned ${response.status}: ${errBody.slice(0, 200)}`
      );
      return {
        sent: false,
        status: response.status,
        error: `Evolution API HTTP ${response.status}`,
      };
    }

    return { sent: true, status: response.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown network error";
    console.error("[WhatsApp] Failed to send message:", message);
    return { sent: false, error: message };
  }
}

/**
 * Fetches live WhatsApp instance connection state from Evolution API.
 */
export async function getWhatsAppConnectionState(): Promise<WhatsAppConnectionState> {
  const config = getEvolutionConfig();
  if (!config) {
    return {
      configured: false,
      instanceName: null,
      state: "unconfigured",
    };
  }

  try {
    const endpoint = `${config.apiUrl}/instance/connectionState/${encodeURIComponent(
      config.instanceName
    )}`;
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        apikey: config.apiKey,
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      return {
        configured: true,
        instanceName: config.instanceName,
        state: "error",
        error: `HTTP ${response.status}`,
      };
    }

    const data = (await response.json().catch(() => ({}))) as {
      instance?: { state?: string };
      state?: string;
    };
    const state = data.instance?.state || data.state || "unknown";

    return {
      configured: true,
      instanceName: config.instanceName,
      state,
    };
  } catch (err) {
    return {
      configured: true,
      instanceName: config.instanceName,
      state: "unreachable",
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}
