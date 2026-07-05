import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import type {
  ConnectionDefaults,
  Country,
  OnCallEnd,
  RegisterArgs,
  ScreenId,
  SoundOverrides,
} from "../types";
import { DialerContext, type DialerApi } from "../dialer/use-dialer";
import { RouterContext, type RouterApi } from "../router/use-router";
import { AudioEngine } from "./audio";
import { resolveCreds } from "./creds";
import { SipEngine } from "./sip-engine";
import { SoftphoneContext, type SoftphoneApi } from "./use-softphone";

export interface SoftphoneProviderProps extends ConnectionDefaults {
  children: ReactNode;
  /** Override the generated ringback/ringtone or disable DTMF tones. */
  sounds?: SoundOverrides;

  // ── router config (all optional, in-memory only) ──
  /** Initial screen id. Default: "home". */
  home?: ScreenId;
  /** Screen id the router switches to during a call. Default: "call". */
  callScreen?: ScreenId;
  /** Where to go when a call ends. "back" (default) returns to the previous screen. */
  onCallEnd?: OnCallEnd;
  /** Clear the composed number after a call ends. Default false. */
  resetOnCallEnd?: boolean;
}

export function SoftphoneProvider({
  children,
  sounds,
  home = "home",
  callScreen = "call",
  onCallEnd = "back",
  resetOnCallEnd = false,
  ...defaults
}: SoftphoneProviderProps) {
  // Stable engine instance for the lifetime of the provider.
  const engineRef = useRef<SipEngine | null>(null);
  if (!engineRef.current) engineRef.current = new SipEngine(new AudioEngine(sounds));
  const engine = engineRef.current;

  useEffect(() => {
    const onUnload = () => engine.unregister();
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      engine.dispose();
    };
  }, [engine]);

  const state = useSyncExternalStore(
    engine.subscribe,
    engine.getState,
    engine.getServerSnapshot,
  );

  // Connection defaults are read fresh on each register() call.
  const defaultsRef = useRef<ConnectionDefaults>(defaults);
  defaultsRef.current = defaults;

  const register = useCallback(
    (args: RegisterArgs) => engine.register(resolveCreds(defaultsRef.current, args)),
    [engine],
  );

  const softphone = useMemo<SoftphoneApi>(
    () => ({
      registration: state.registration,
      call: state.call,
      isMuted: state.isMuted,
      isOnHold: state.isOnHold,
      error: state.error,
      lastDialed: state.lastDialed,
      callerIds: state.callerIds,
      selectedCallerId: state.selectedCallerId,
      setSelectedCallerId: (e164) => engine.setSelectedCallerId(e164),
      register,
      unregister: () => engine.unregister(),
      reconnect: () => engine.reconnect(),
      placeCall: (n) => engine.placeCall(n),
      answer: () => engine.answer(),
      hangup: () => engine.hangup(),
      toggleMute: () => engine.toggleMute(),
      toggleHold: () => engine.toggleHold(),
      sendDtmf: (d) => engine.sendDtmf(d),
      playTone: (d) => engine.playTone(d),
    }),
    [state, engine, register],
  );

  // ── dial composer ───────────────────────────────────────────────────────
  // `number` is the local part the user types; `country` holds the dial code
  // separately, and `e164` is the full dialable number (code + local).
  const [number, setNumber] = useState("");
  const [country, setCountry] = useState<Country | null>(null);

  const dialer = useMemo<DialerApi>(
    () => ({
      number,
      setNumber,
      append: (char) => setNumber((n) => n + char),
      backspace: () => setNumber((n) => n.slice(0, -1)),
      clear: () => setNumber(""),
      country,
      setCountry,
      // Full dialable number. If the code is already typed into `number`
      // (e.g. detected from an intl number), don't prepend it again.
      e164:
        country?.dialCode && !number.startsWith(country.dialCode)
          ? country.dialCode + number
          : number,
    }),
    [number, country],
  );

  // ── in-memory router ──────────────────────────────────────────────────────
  const [current, setCurrent] = useState<ScreenId>(home);
  const historyRef = useRef<ScreenId[]>([]);
  const [canGoBack, setCanGoBack] = useState(false);

  const go = useCallback((id: ScreenId) => {
    setCurrent((cur) => {
      if (id === cur) return cur;
      historyRef.current.push(cur);
      return id;
    });
    setCanGoBack(true);
  }, []);

  const back = useCallback(() => {
    setCurrent((cur) => {
      const prev = historyRef.current.pop();
      setCanGoBack(historyRef.current.length > 0);
      return prev ?? cur;
    });
  }, []);

  const router = useMemo<RouterApi>(
    () => ({ current, go, back, canGoBack }),
    [current, go, back, canGoBack],
  );

  // Auto call-takeover: enter the call screen on a call, return when it ends.
  const inCall = state.call != null;
  const wasInCall = useRef(false);
  useEffect(() => {
    if (inCall && !wasInCall.current) {
      wasInCall.current = true;
      go(callScreen);
    } else if (!inCall && wasInCall.current) {
      wasInCall.current = false;
      if (resetOnCallEnd) setNumber("");
      if (onCallEnd === "back") back();
      else go(onCallEnd);
    }
  }, [inCall, callScreen, onCallEnd, resetOnCallEnd, go, back]);

  return (
    <SoftphoneContext.Provider value={softphone}>
      <DialerContext.Provider value={dialer}>
        <RouterContext.Provider value={router}>{children}</RouterContext.Provider>
      </DialerContext.Provider>
    </SoftphoneContext.Provider>
  );
}
