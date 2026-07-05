import { forwardRef, useRef, type ButtonHTMLAttributes } from "react";
import { useDialer } from "../dialer/use-dialer";
import { Slot } from "./slot";

export interface BackspaceProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  /** Hold duration (ms) that clears the whole number instead of deleting one. Default 450. */
  holdDelay?: number;
}

/**
 * Deletes the last character on a tap; clears the whole number when held.
 * (tap → backspace, press-and-hold → clear).
 */
export const Backspace = forwardRef<HTMLButtonElement, BackspaceProps>(
  function Backspace(
    {
      asChild,
      holdDelay = 450,
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      onPointerCancel,
      children,
      ...props
    },
    ref,
  ) {
    const { backspace, clear } = useDialer();
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const cleared = useRef(false);

    const stop = () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };

    const Comp: any = asChild ? Slot : "button";

    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : "button"}
        data-softphone-backspace=""
        onPointerDown={(e: React.PointerEvent<HTMLButtonElement>) => {
          onPointerDown?.(e);
          cleared.current = false;
          timer.current = setTimeout(() => {
            cleared.current = true;
            clear();
          }, holdDelay);
        }}
        onPointerUp={(e: React.PointerEvent<HTMLButtonElement>) => {
          onPointerUp?.(e);
          stop();
          if (!cleared.current) backspace();
        }}
        onPointerLeave={(e: React.PointerEvent<HTMLButtonElement>) => {
          onPointerLeave?.(e);
          stop();
        }}
        onPointerCancel={(e: React.PointerEvent<HTMLButtonElement>) => {
          onPointerCancel?.(e);
          stop();
        }}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
