// Public types for @innocalls-com/softphone

export interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface CallerId {
  /** E.164 number presented to the callee. */
  e164: string;
  /** Optional human label for pickers. */
  label?: string;
}

/**
 * A country option for the dial composer. The consumer supplies the list;
 * selecting one prepends `dialCode` to the composed number.
 */
export interface Country {
  /** International dial code, e.g. "+20". */
  dialCode: string;
  /** ISO-3166 alpha-2 code — used for the flag emoji and as the option key. */
  iso2?: string;
  /** Display name. */
  name?: string;
}

/**
 * Connection defaults set once on the provider. Stable for a whole system —
 * the WebSocket endpoint, SIP host and ICE servers rarely change per extension.
 */
export interface ConnectionDefaults {
  wssUrl?: string;
  sipHost?: string;
  iceServers?: IceServer[];
  userAgent?: string;
  callerIds?: CallerId[];
}

/**
 * Per-extension login arguments passed to `register()`. Carries the identity
 * that changes per user; any connection default can also be overridden here.
 */
export interface RegisterArgs {
  /** Extension / user part; combined with the resolved `sipHost`. */
  name?: string;
  /** Full AOR (e.g. "sip:1001@example.com"); overrides `name` + `sipHost`. */
  sipUri?: string;
  /** SIP secret or short-lived token used for digest auth. */
  password: string;
  displayName?: string;

  // Optional per-call overrides of the provider defaults:
  wssUrl?: string;
  sipHost?: string;
  iceServers?: IceServer[];
  userAgent?: string;
  callerIds?: CallerId[];
}

/** Fully-resolved credentials (defaults merged with register args). */
export interface ResolvedCreds {
  wssUrl: string;
  sipUri: string;
  password: string;
  displayName: string;
  iceServers: IceServer[];
  userAgent: string;
  callerIds: CallerId[];
}

export type RegistrationStatus =
  | "unregistered"
  | "connecting"
  | "registered"
  | "failed";

export type CallDirection = "inbound" | "outbound";

export type CallPhase =
  | "idle"
  | "dialing" // outbound, before the remote answers
  | "ringing" // inbound, before we answer
  | "active" // media flowing
  | "ended"; // just finished (brief linger before reset to idle)

export type CallEndReason =
  | "hangup"
  | "busy"
  | "rejected"
  | "canceled"
  | "missed"
  | "no-answer"
  | "media-denied"
  | "failed";

export interface CallInfo {
  direction: CallDirection;
  /** Remote number / user part. */
  number: string;
  displayName?: string;
  phase: CallPhase;
  /** epoch ms when the call connected (phase became "active"). */
  answeredAt?: number;
  /** set once the call has ended. */
  endReason?: CallEndReason;
}

/** Optional overrides for the generated sounds. Provide a URL to use your own. */
export interface SoundOverrides {
  ringback?: string;
  ringtone?: string;
  /**
   * DTMF key tone. `false` disables it; a function returning a URL per digit
   * plays your own audio (e.g. mp3s); otherwise a tone is generated.
   */
  dtmf?: boolean | ((digit: string) => string | undefined);
}

export type ScreenId = string;

/** Where to navigate when a call ends. "back" returns to the previous screen. */
export type OnCallEnd = "back" | ScreenId;
