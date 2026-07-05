import { createContext, useContext } from "react";
import type {
  CallInfo,
  CallerId,
  RegisterArgs,
  RegistrationStatus,
} from "../types";

export interface SoftphoneApi {
  /** SIP registration status. */
  registration: RegistrationStatus;
  /** The active call, or null when idle. */
  call: CallInfo | null;
  isMuted: boolean;
  isOnHold: boolean;
  /** Last engine error message, if any. */
  error: string | null;
  /** The last number placed via placeCall — for redial when the input is empty. */
  lastDialed: string | null;

  /** Available outbound caller IDs (from the resolved creds). */
  callerIds: CallerId[];
  selectedCallerId: string | null;
  setSelectedCallerId: (e164: string) => void;

  /** Log in / register an extension. Merges provider defaults with these args. */
  register: (args: RegisterArgs) => Promise<void>;
  /** Log out / tear down the UA. */
  unregister: () => void;
  /** Re-register using the most recent credentials. */
  reconnect: () => void;

  placeCall: (number: string) => void;
  answer: () => void;
  hangup: () => void;
  toggleMute: () => void;
  toggleHold: () => void;
  /** Send a DTMF digit on the active call (and play the local tone). */
  sendDtmf: (digit: string) => void;
  /** Play the local key tone only (used while composing a number). */
  playTone: (digit: string) => void;
}

export const SoftphoneContext = createContext<SoftphoneApi | null>(null);

/** Access the SIP engine state and actions. */
export function useSoftphone(): SoftphoneApi {
  const ctx = useContext(SoftphoneContext);
  if (!ctx) throw new Error("useSoftphone must be used within <SoftphoneProvider>");
  return ctx;
}
