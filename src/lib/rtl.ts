export type TextDirectionValue = "LTR" | "RTL" | "AUTO";

// Matches Arabic, Urdu, Persian, and presentation-form Unicode ranges
const RTL_SCRIPT_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

// Urdu-specific characters (ٹ ڈ ڑ ں ے ہ ھ گ پ چ ژ)
const URDU_SPECIFIC_REGEX = /[\u0679\u0688\u0691\u06BA\u06D2\u06C1\u06BE\u06AF\u067E\u0686\u0698]/;

export function hasRtlScript(text: string): boolean {
  return RTL_SCRIPT_REGEX.test(text);
}

/**
 * Resolves the effective HTML direction ("ltr" | "rtl") for a question or option.
 */
export function resolveTextDirection(
  configured: TextDirectionValue,
  text: string
): "ltr" | "rtl" {
  if (configured === "RTL") return "rtl";
  if (configured === "LTR") return "ltr";
  return hasRtlScript(text) ? "rtl" : "ltr";
}

/**
 * Infers a language code ("en" | "ur" | "ar") when not explicitly provided.
 */
export function inferLanguageCode(text: string): "en" | "ur" | "ar" {
  if (!hasRtlScript(text)) return "en";
  return URDU_SPECIFIC_REGEX.test(text) ? "ur" : "ar";
}
