import { useCallback, useEffect, useMemo, useState } from "react";
import type { Country } from "../types";
import { countryKey, detectCountry, replaceDialCode } from "../countries";
import { useDialer } from "./use-dialer";

export interface UseCountryPickerParams {
  /** Country options. The first is the fallback/default (e.g. a "Global" entry). */
  options: Country[];
  /**
   * localStorage key for pinned favorites. Pass null to disable persistence.
   * Default: "innortc:pinned-countries".
   */
  storageKey?: string | null;
}

export interface CountryPickerApi {
  /** Active country: detected from the composed number, else the first option. */
  active: Country | null;
  /** Options ordered pinned-first (stable within each group). */
  items: Country[];
  isPinned: (country: Country) => boolean;
  togglePin: (country: Country) => void;
  /** Select a country — prepends/replaces its dial code in the composed number. */
  select: (country: Country) => void;
}

const DEFAULT_STORAGE_KEY = "innortc:pinned-countries";

/**
 * Headless country-picker behavior bound to the dial composer: active-country
 * detection, favorites (pin-to-top, persisted to localStorage) and select
 * (prepend/replace dial code). Render your own UI from the returned data.
 */
export function useCountryPicker({
  options,
  storageKey = DEFAULT_STORAGE_KEY,
}: UseCountryPickerParams): CountryPickerApi {
  const { number, setNumber } = useDialer();
  const [pinned, setPinned] = useState<string[]>([]);

  useEffect(() => {
    if (!storageKey || typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setPinned(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  const pinnedSet = useMemo(() => new Set(pinned), [pinned]);

  const active = useMemo(
    () => detectCountry(number, options) ?? options[0] ?? null,
    [number, options],
  );

  const items = useMemo(
    () =>
      [...options].sort(
        (a, b) =>
          (pinnedSet.has(countryKey(a)) ? 0 : 1) -
          (pinnedSet.has(countryKey(b)) ? 0 : 1),
      ),
    [options, pinnedSet],
  );

  const isPinned = useCallback(
    (c: Country) => pinnedSet.has(countryKey(c)),
    [pinnedSet],
  );

  const togglePin = useCallback(
    (c: Country) => {
      const k = countryKey(c);
      setPinned((prev) => {
        const next = prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k];
        if (storageKey && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            /* ignore */
          }
        }
        return next;
      });
    },
    [storageKey],
  );

  const select = useCallback(
    (c: Country) => setNumber(replaceDialCode(number, c, options)),
    [number, options, setNumber],
  );

  return { active, items, isPinned, togglePin, select };
}
