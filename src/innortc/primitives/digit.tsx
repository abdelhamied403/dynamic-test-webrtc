import { forwardRef, type ButtonHTMLAttributes } from "react";
import { useDialer } from "../dialer/use-dialer";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface DigitProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** The character this key represents, e.g. "1", "0", "*", "#". */
  value: string;
  /** Render onto the child element instead of a <button>. */
  asChild?: boolean;
}

/**
 * A dial key. While composing it appends `value` to the number and plays the
 * key tone; during an active call it sends `value` as DTMF instead.
 */
export const Digit = forwardRef<HTMLButtonElement, DigitProps>(function Digit(
  { value, asChild, onClick, children, ...props },
  ref,
) {
  const { call, sendDtmf, playTone } = useSoftphone();
  const dialer = useDialer();
  const Comp: any = asChild ? Slot : "button";

  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      data-softphone-digit=""
      onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(e);
        if (call?.phase === "active") {
          sendDtmf(value);
        } else {
          dialer.append(value);
          playTone(value);
        }
      }}
      {...props}
    >
      {children ?? value}
    </Comp>
  );
});
