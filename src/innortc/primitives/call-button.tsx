import { forwardRef, type ButtonHTMLAttributes } from "react";
import { useDialer } from "../dialer/use-dialer";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface CallButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  /** Number to dial. Defaults to the composer's full number (dial code + local). */
  number?: string;
}

/**
 * Places an outbound call to the composer's `e164` (or the `number` prop).
 * When the input is empty, the first press **refills** it with the last dialed
 * number (so the next press dials it). Disables itself when not registered or
 * when there's nothing to dial or redial — override with `disabled`.
 */
export const CallButton = forwardRef<HTMLButtonElement, CallButtonProps>(
  function CallButton(
    { asChild, number, onClick, disabled, children, ...props },
    ref,
  ) {
    const { registration, placeCall, lastDialed } = useSoftphone();
    const dialer = useDialer();
    const hasLocal = dialer.number.trim() !== "";
    const canAct = number != null || hasLocal || !!lastDialed;
    const isDisabled = disabled ?? (registration !== "registered" || !canAct);
    const Comp: any = asChild ? Slot : "button";

    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : "button"}
        data-softphone-call-button=""
        disabled={isDisabled}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(e);
          if (isDisabled) return;
          if (number != null) placeCall(number);
          else if (hasLocal) placeCall(dialer.e164);
          else if (lastDialed) dialer.setNumber(lastDialed); // refill; next press dials
        }}
        {...props}
      >
        {children ?? "Call"}
      </Comp>
    );
  },
);
