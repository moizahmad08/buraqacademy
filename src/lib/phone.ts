import { parsePhoneNumberFromString } from "libphonenumber-js";

/**
 * Normalizes a Pakistani or international phone number to strict E.164 format.
 * Examples:
 *  - "0300 1234567"   -> "+923001234567"
 *  - "+923001234567"  -> "+923001234567"
 *  - "00923001234567" -> "+923001234567"
 * Returns null if the phone number is invalid.
 */
export function normalizePhoneNumber(input: string): string | null {
  const cleaned = input.trim().replace(/^00/, "+");
  if (!cleaned) return null;

  const parsed = parsePhoneNumberFromString(cleaned, "PK");
  if (!parsed || !parsed.isValid()) {
    return null;
  }
  return parsed.number;
}

export function isPhoneLike(identifier: string): boolean {
  const trimmed = identifier.trim();
  return !trimmed.includes("@") && /^[+\d\s()-]{7,20}$/.test(trimmed);
}
