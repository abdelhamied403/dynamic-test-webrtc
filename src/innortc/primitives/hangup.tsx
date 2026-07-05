import { forwardRef, type ButtonHTMLAttributes } from "react";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface HangupProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

/** Ends / declines the current call. */
export const Hangup = forwardRef<HTMLButtonElement, HangupProps>(function Hangup(
  { asChild, onClick, children, ...props },
  ref,
) {
  const { hangup } = useSoftphone();
  const Comp: any = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      data-softphone-hangup=""
      onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(e);
        hangup();
      }}
      {...props}
    >
      {children ?? "End"}
    </Comp>
  );
});
