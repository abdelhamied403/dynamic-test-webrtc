import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface HoldToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  asChild?: boolean;
  /** Custom rendering. Receives whether the call is currently on hold. */
  children?: ReactNode | ((onHold: boolean) => ReactNode);
}

/** Toggles hold on the active call. Sets `data-active` when on hold. */
export const HoldToggle = forwardRef<HTMLButtonElement, HoldToggleProps>(
  function HoldToggle({ asChild, onClick, children, ...props }, ref) {
    const { isOnHold, toggleHold } = useSoftphone();
    const Comp: any = asChild ? Slot : "button";
    const content =
      typeof children === "function"
        ? children(isOnHold)
        : (children ?? (isOnHold ? "Resume" : "Hold"));

    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : "button"}
        data-softphone-hold=""
        data-active={isOnHold ? "" : undefined}
        aria-pressed={isOnHold}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(e);
          toggleHold();
        }}
        {...props}
      >
        {content}
      </Comp>
    );
  },
);
