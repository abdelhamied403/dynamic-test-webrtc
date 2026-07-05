import {
  forwardRef,
  useEffect,
  useState,
  type HTMLAttributes,
} from "react";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface TimerProps extends HTMLAttributes<HTMLSpanElement> {
  asChild?: boolean;
  /** Format the elapsed seconds. Defaults to mm:ss. */
  format?: (seconds: number) => string;
}

function mmss(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Live duration of the active call (00:00 until connected). */
export const Timer = forwardRef<HTMLSpanElement, TimerProps>(function Timer(
  { asChild, format = mmss, ...props },
  ref,
) {
  const { call } = useSoftphone();
  const answeredAt = call?.phase === "active" ? call.answeredAt : undefined;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!answeredAt) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [answeredAt]);

  const seconds = answeredAt ? Math.max(0, Math.floor((now - answeredAt) / 1000)) : 0;
  const Comp: any = asChild ? Slot : "span";

  return (
    <Comp ref={ref} data-softphone-timer="" {...props}>
      {format(seconds)}
    </Comp>
  );
});
