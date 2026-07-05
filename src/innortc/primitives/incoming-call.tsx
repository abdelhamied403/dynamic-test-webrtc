import { Fragment, type ReactNode } from "react";
import { useSoftphone } from "../engine/use-softphone";
import type { CallInfo } from "../types";

export interface IncomingCallProps {
  /** Rendered only while an inbound call is ringing. May be a render-prop. */
  children: ReactNode | ((call: CallInfo) => ReactNode);
}

/** Renders its children only when there is an inbound call ringing. */
export function IncomingCall({ children }: IncomingCallProps) {
  const { call } = useSoftphone();
  if (!call || call.direction !== "inbound" || call.phase !== "ringing") {
    return null;
  }
  return (
    <Fragment>{typeof children === "function" ? children(call) : children}</Fragment>
  );
}
