import type { Country } from "./types";

/**
 * ISO-3166 alpha-2 → flag emoji via regional-indicator letters. No assets/CDN.
 * e.g. flagEmoji("EG") → 🇪🇬 ; anything else → 🌐
 */
export function flagEmoji(iso2: string): string {
  if (iso2.length !== 2) return "\u{1F310}";
  return String.fromCodePoint(
    ...[...iso2.toUpperCase()].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65),
  );
}

/** Stable identity for a country option (used for keys and favorites). */
export function countryKey(c: Country): string {
  return c.iso2 || c.name || c.dialCode;
}

/**
 * Detect the country from a typed number against `options`. Matches explicit
 * international numbers (leading `+` or `00`) by longest dial code first, and
 * also matches partial input (a code that starts with what's typed) so the flag
 * can update as the user types. Options with an empty dial code (e.g. "Global")
 * are ignored. Returns null when nothing matches.
 */
export function detectCountry(input: string, options: Country[]): Country | null {
  if (!input) return null;
  const s = input.startsWith("00") ? "+" + input.slice(2) : input;
  if (!s.startsWith("+")) return null;
  const digits = s.slice(1);
  if (!digits) return null;

  const sorted = options
    .filter((o) => o.dialCode)
    .sort((a, b) => b.dialCode.length - a.dialCode.length);
  for (const c of sorted) {
    const code = c.dialCode.slice(1); // without "+"
    if (digits.startsWith(code) || code.startsWith(digits)) return c;
  }
  return null;
}

/**
 * Prepend `country`'s dial code to `number`, replacing any code already present.
 * A country with an empty dial code (e.g. "Global") strips the existing code.
 */
export function replaceDialCode(
  number: string,
  country: Country,
  options: Country[],
): string {
  const current = detectCountry(number, options);
  let local = number;
  if (current && number.startsWith(current.dialCode)) {
    local = number.slice(current.dialCode.length);
  } else if (number.startsWith("+")) {
    local = number.replace(/^\+\d*/, "");
  } else if (number.startsWith("00")) {
    local = number.replace(/^00\d*/, "");
  }
  return country.dialCode + local;
}
