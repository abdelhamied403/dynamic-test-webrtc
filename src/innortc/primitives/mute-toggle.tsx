import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface MuteToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  asChild?: boolean;
  /** Custom rendering. Receives whether the call is currently muted. */
  children?: ReactNode | ((muted: boolean) => ReactNode);
}

/** Toggles mute on the active call. Sets `data-active` when muted. */
export const MuteToggle = forwardRef<HTMLButtonElement, MuteToggleProps>(
  function MuteToggle({ asChild, onClick, children, ...props }, ref) {
    const { isMuted, toggleMute } = useSoftphone();
    const Comp: any = asChild ? Slot : "button";
    const content =
      typeof children === "function"
        ? children(isMuted)
        : (children ?? (isMuted ? "Unmute" : "Mute"));

    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : "button"}
        data-softphone-mute=""
        data-active={isMuted ? "" : undefined}
        aria-pressed={isMuted}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(e);
          toggleMute();
        }}
        {...props}
      >
        {content}
      </Comp>
    );
  },
);
