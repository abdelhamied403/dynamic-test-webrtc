import { useState } from "react";
import {
  SoftphoneProvider,
  useSoftphone,
  useDialer,
  useRouter,
  Status,
  PhoneInput,
  Digit,
  CallButton,
  Backspace,
  Timer,
  MuteToggle,
  HoldToggle,
  Hangup,
  Answer,
  IncomingCall,
} from "./innortc";

/**
 * A throwaway host app to poke at the package. Fill in your SIP connection
 * details below (or via the login form) and register to test a real call.
 */
export default function App() {
  return (
    <SoftphoneProvider
      // Connection defaults — override with your dev SIP gateway.
      wssUrl={import.meta.env.VITE_WSS_URL ?? "wss://sip.example.com:7443"}
      sipHost={import.meta.env.VITE_SIP_HOST ?? "example.com"}
      home="dialpad"
      callScreen="call"
      onCallEnd="back"
    >
      <div className="shell">
        <header>
          <h1>innortc playground</h1>
          <Status />
        </header>
        <Login />
        <Screens />
      </div>
    </SoftphoneProvider>
  );
}

function Screens() {
  const { current } = useRouter();
  switch (current) {
    case "call":
      return <CallScreen />;
    default:
      return <DialpadScreen />;
  }
}

function Login() {
  const { register, unregister, registration } = useSoftphone();
  const [ext, setExt] = useState("");
  const [password, setPassword] = useState("");

  if (registration === "registered") {
    return (
      <section className="card">
        <span>Registered as {ext || "extension"}</span>
        <button onClick={() => unregister()}>Unregister</button>
      </section>
    );
  }

  return (
    <section className="card">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          register({ name: ext, password, displayName: ext });
        }}
      >
        <input
          placeholder="extension"
          value={ext}
          onChange={(e) => setExt(e.target.value)}
        />
        <input
          placeholder="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" disabled={registration === "connecting"}>
          {registration === "connecting" ? "Connecting…" : "Register"}
        </button>
      </form>
      {registration === "failed" && <p className="err">Registration failed.</p>}
    </section>
  );
}

function DialpadScreen() {
  const { number } = useDialer();
  return (
    <section className="card dialpad">
      <PhoneInput placeholder="Enter a number" />
      <div className="keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((d) => (
          <Digit key={d} value={d}>
            {d}
          </Digit>
        ))}
      </div>
      <div className="row">
        <CallButton disabled={!number}>Call</CallButton>
        <Backspace>⌫</Backspace>
      </div>
    </section>
  );
}

function CallScreen() {
  const { call } = useSoftphone();
  return (
    <section className="card call">
      <IncomingCall>
        <p>Incoming call…</p>
      </IncomingCall>
      <h2>{call?.displayName ?? call?.number ?? "—"}</h2>
      <p className="phase">{call?.phase}</p>
      <Timer />
      <div className="row">
        {call?.direction === "inbound" && call.phase === "ringing" && <Answer>Answer</Answer>}
        <MuteToggle>Mute</MuteToggle>
        <HoldToggle>Hold</HoldToggle>
        <Hangup>Hang up</Hangup>
      </div>
    </section>
  );
}
