import { createContext, useContext } from "react";
import type { ScreenId } from "../types";

export interface RouterApi {
  /** The active screen id. Starts at `home`; auto-switches to `callScreen` during a call. */
  current: ScreenId;
  /** Navigate to a screen (pushes the current one onto the back stack). */
  go: (id: ScreenId) => void;
  /** Return to the previous screen. */
  back: () => void;
  /** Whether there is a screen to go `back()` to. */
  canGoBack: boolean;
}

export const RouterContext = createContext<RouterApi | null>(null);

/**
 * In-memory screen router. Holds a single `current` screen id and never touches
 * the URL or browser history. The provider auto-navigates to the call screen on
 * incoming/outgoing calls and returns when the call ends.
 */
export function useRouter(): RouterApi {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter must be used within <SoftphoneProvider>");
  return ctx;
}
