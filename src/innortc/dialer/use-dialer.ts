import { createContext, useContext } from "react";
import type { Country } from "../types";

export interface DialerApi {
  /** The local number being composed (without the country dial code). */
  number: string;
  setNumber: (value: string) => void;
  /** Append a character (digit, *, #, +) to the local number. */
  append: (char: string) => void;
  /** Remove the last character of the local number. */
  backspace: () => void;
  /** Clear the local number. */
  clear: () => void;
  /** The currently selected country (null until one is chosen). */
  country: Country | null;
  /** Select a country. Does not modify the composed number. */
  setCountry: (country: Country) => void;
  /** Full dialable number: the selected country's dial code + the local number. */
  e164: string;
}

export const DialerContext = createContext<DialerApi | null>(null);

/** Shared "dial composer" state — what `<Digit>`, `<PhoneInput>` and `<CallButton>` agree on. */
export function useDialer(): DialerApi {
  const ctx = useContext(DialerContext);
  if (!ctx) throw new Error("useDialer must be used within <SoftphoneProvider>");
  return ctx;
}
