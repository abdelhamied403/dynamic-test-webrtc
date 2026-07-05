import type {
  CallEndReason,
  CallInfo,
  CallPhase,
  CallerId,
  RegistrationStatus,
  ResolvedCreds,
} from "../types";
import { AudioEngine } from "./audio";

export interface EngineState {
  registration: RegistrationStatus;
  call: CallInfo | null;
  isMuted: boolean;
  isOnHold: boolean;
  callerIds: CallerId[];
  selectedCallerId: string | null;
  error: string | null;
  /** The last number placed via placeCall (for redial). */
  lastDialed: string | null;
}

const INITIAL_STATE: EngineState = {
  registration: "unregistered",
  call: null,
  isMuted: false,
  isOnHold: false,
  callerIds: [],
  selectedCallerId: null,
  error: null,
  lastDialed: null,
};

type Listener = () => void;

/** How long an ended call lingers on screen before resetting to idle. */
const END_LINGER_MS = 1500;

/**
 * Framework-agnostic SIP/WebRTC engine wrapping jsSIP. Owns the UA and the
 * active RTCSession, exposes an immutable state snapshot via subscribe/getState
 * (consumed by React through useSyncExternalStore).
 *
 * It performs the SIP registration handshake (digest auth) but never fetches
 * credentials — those are resolved by the caller and passed to `register()`.
 */
export class SipEngine {
  private state: EngineState = INITIAL_STATE;
  private listeners = new Set<Listener>();

  private ua: any = null;
  private session: any = null;
  private creds: ResolvedCreds | null = null;
  private wantRegistered = false;
  private endTimer: ReturnType<typeof setTimeout> | null = null;
  private remoteAudio: HTMLAudioElement | null = null;

  constructor(private audio: AudioEngine) {}

  // ── external store ──────────────────────────────────────────────────────
  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getState = (): EngineState => this.state;
  getServerSnapshot = (): EngineState => INITIAL_STATE;

  private set(patch: Partial<EngineState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private patchCall(patch: Partial<CallInfo>): void {
    if (!this.state.call) return;
    this.set({ call: { ...this.state.call, ...patch } });
  }

  // ── registration ─────────────────────────────────────────────────────────
  async register(creds: ResolvedCreds): Promise<void> {
    this.unregister();
    this.creds = creds;
    this.wantRegistered = true;
    this.set({
      registration: "connecting",
      error: null,
      callerIds: creds.callerIds,
      selectedCallerId: creds.callerIds[0]?.e164 ?? null,
    });

    let JsSIP: any;
    try {
      const mod: any = await import("jssip");
      JsSIP = mod.default ?? mod;
    } catch (err) {
      this.set({ registration: "failed", error: "Failed to load jsSIP." });
      return void err;
    }
    // A newer register() may have superseded us while jsSIP loaded.
    if (!this.wantRegistered || this.creds !== creds) return;

    try {
      const socket = new JsSIP.WebSocketInterface(creds.wssUrl);
      const ua = new JsSIP.UA({
        sockets: [socket],
        uri: creds.sipUri,
        password: creds.password,
        display_name: creds.displayName,
        register: true,
        user_agent: creds.userAgent,
      });
      this.ua = ua;

      ua.on("registered", () => this.set({ registration: "registered", error: null }));
      ua.on("unregistered", () => {
        if (this.wantRegistered) this.set({ registration: "connecting" });
        else this.set({ registration: "unregistered" });
      });
      ua.on("registrationFailed", (e: any) =>
        this.set({
          registration: "failed",
          error: e?.cause ?? "Registration failed",
        }),
      );
      ua.on("newRTCSession", (e: any) => this.onNewSession(e));

      ua.start();
    } catch (err: any) {
      this.set({ registration: "failed", error: err?.message ?? "SIP error" });
    }
  }

  unregister(): void {
    this.wantRegistered = false;
    this.clearEndTimer();
    if (this.session) {
      try {
        this.session.terminate();
      } catch {
        /* already gone */
      }
      this.session = null;
    }
    if (this.ua) {
      try {
        this.ua.stop();
      } catch {
        /* already stopped */
      }
      this.ua = null;
    }
    this.audio.stopRinging();
    this.detachRemote();
    this.set({
      registration: "unregistered",
      call: null,
      isMuted: false,
      isOnHold: false,
    });
  }

  /** Re-register using the most recent credentials (e.g. a manual reconnect). */
  reconnect(): void {
    if (this.creds) void this.register(this.creds);
  }

  setSelectedCallerId(e164: string): void {
    this.set({ selectedCallerId: e164 });
  }

  // ── outgoing / incoming ────────────────────────────────────────────────────
  placeCall(number: string): void {
    if (!this.ua || !this.creds || this.session) return;
    const target = number.startsWith("sip:")
      ? number
      : `sip:${number}@${hostOf(this.creds.sipUri)}`;
    const callerId = this.state.selectedCallerId;
    const session = this.ua.call(target, {
      mediaConstraints: { audio: true, video: false },
      pcConfig: { iceServers: this.creds.iceServers },
      extraHeaders: callerId ? [`X-Caller-Id: ${callerId}`] : [],
    });
    this.clearEndTimer();
    this.set({
      isMuted: false,
      isOnHold: false,
      lastDialed: number,
      call: { direction: "outbound", number, phase: "dialing" },
    });
    this.bindSession(session);
  }

  answer(): void {
    if (!this.session || !this.creds) return;
    this.audio.stopRinging();
    this.session.answer({
      mediaConstraints: { audio: true, video: false },
      pcConfig: { iceServers: this.creds.iceServers },
    });
  }

  hangup(): void {
    if (!this.session) return;
    try {
      this.session.terminate();
    } catch {
      /* noop */
    }
  }

  toggleMute(): void {
    if (!this.session) return;
    if (this.state.isMuted) this.session.unmute({ audio: true });
    else this.session.mute({ audio: true });
    this.set({ isMuted: !this.state.isMuted });
  }

  toggleHold(): void {
    if (!this.session) return;
    if (this.state.isOnHold) this.session.unhold();
    else this.session.hold();
    this.set({ isOnHold: !this.state.isOnHold });
  }

  /** Send a DTMF digit on the active call (also plays the local tone). */
  sendDtmf(digit: string): void {
    this.audio.playDtmf(digit);
    if (this.session && this.state.call?.phase === "active") {
      try {
        this.session.sendDTMF(digit);
      } catch {
        /* noop */
      }
    }
  }

  /** Play the local key tone without sending anything (used while composing). */
  playTone(digit: string): void {
    this.audio.playDtmf(digit);
  }

  dispose(): void {
    this.unregister();
    this.audio.dispose();
    this.listeners.clear();
  }

  // ── session wiring ─────────────────────────────────────────────────────────
  private onNewSession(e: any): void {
    const session = e.session;
    if (session.direction !== "incoming") return;

    // One call at a time — reject extra inbound sessions.
    if (this.session) {
      try {
        session.terminate({ status_code: 486, reason_phrase: "Busy Here" });
      } catch {
        /* noop */
      }
      return;
    }

    const number: string = session.remote_identity?.uri?.user ?? "unknown";
    const displayName: string | undefined = session.remote_identity?.display_name;
    this.clearEndTimer();
    this.set({
      isMuted: false,
      isOnHold: false,
      call: { direction: "inbound", number, displayName, phase: "ringing" },
    });
    this.audio.startRingtone();
    this.bindSession(session);
  }

  private bindSession(session: any): void {
    this.session = session;

    session.on("progress", () => {
      // Remote end is alerting. For outbound this is the "ringing" phase
      // (distinct from the initial "dialing"); play ringback.
      if (this.state.call?.direction === "outbound") this.audio.startRingback();
      this.setPhase("ringing");
    });
    session.on("accepted", () => this.onActive());
    session.on("confirmed", () => this.onActive());
    session.on("peerconnection", (ev: any) => this.attachRemote(ev.peerconnection));
    session.on("ended", (ev: any) => this.onEnded(reasonFrom(ev, false)));
    session.on("failed", (ev: any) => this.onEnded(reasonFrom(ev, true)));

    if (session.connection) this.attachRemote(session.connection);
  }

  private onActive(): void {
    this.audio.stopRinging();
    this.setPhase("active", { answeredAt: Date.now() });
  }

  private onEnded(reason: CallEndReason): void {
    this.audio.stopRinging();
    this.session = null;
    this.detachRemote();
    this.patchCall({ phase: "ended", endReason: reason });
    this.set({ isMuted: false, isOnHold: false });
    this.clearEndTimer();
    this.endTimer = setTimeout(() => this.set({ call: null }), END_LINGER_MS);
  }

  private setPhase(phase: CallPhase, extra?: Partial<CallInfo>): void {
    this.patchCall({ phase, ...extra });
  }

  // ── remote media ───────────────────────────────────────────────────────────
  private attachRemote(pc: RTCPeerConnection): void {
    if (typeof document === "undefined") return;
    if (!this.remoteAudio) {
      this.remoteAudio = document.createElement("audio");
      this.remoteAudio.autoplay = true;
      this.remoteAudio.hidden = true;
      document.body.appendChild(this.remoteAudio);
    }
    const bind = () => {
      const stream = new MediaStream();
      pc.getReceivers().forEach((r) => r.track && stream.addTrack(r.track));
      if (this.remoteAudio) this.remoteAudio.srcObject = stream;
    };
    pc.addEventListener("track", bind);
    bind();
  }

  private detachRemote(): void {
    if (this.remoteAudio) {
      this.remoteAudio.srcObject = null;
      this.remoteAudio.remove();
      this.remoteAudio = null;
    }
  }

  private clearEndTimer(): void {
    if (this.endTimer) {
      clearTimeout(this.endTimer);
      this.endTimer = null;
    }
  }
}

function hostOf(uri: string): string {
  const m = uri.match(/@([^;>]+)/);
  return m ? m[1] : "";
}

function reasonFrom(ev: any, failed: boolean): CallEndReason {
  const cause: string = ev?.cause ?? "";
  switch (cause) {
    case "Busy":
      return "busy";
    case "Rejected":
    case "SIP Failure Code":
      return "rejected";
    case "Canceled":
      return "canceled";
    case "Unavailable":
    case "No Answer":
      return "no-answer";
    case "User Denied Media Access":
      return "media-denied";
    default:
      return failed ? "failed" : "hangup";
  }
}
