import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { useSoftphone } from "../engine/use-softphone";
import type { RegistrationStatus } from "../types";
import { Slot } from "./slot";

const LABELS: Record<RegistrationStatus, string> = {
  unregistered: "Offline",
  connecting: "Connecting…",
  registered: "Ready",
  failed: "Failed",
};

export interface StatusProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  asChild?: boolean;
  /** Custom rendering. Receives the current registration status. */
  children?: ReactNode | ((status: RegistrationStatus) => ReactNode);
}

/**
 * Reflects SIP registration status. Sets `data-status` for styling and renders
 * a default label, a static child, or a render-prop child.
 */
export const Status = forwardRef<HTMLSpanElement, StatusProps>(function Status(
  { asChild, children, ...props },
  ref,
) {
  const { registration } = useSoftphone();
  const Comp: any = asChild ? Slot : "span";
  const content =
    typeof children === "function"
      ? children(registration)
      : (children ?? LABELS[registration]);

  return (
    <Comp
      ref={ref}
      data-softphone-status=""
      data-status={registration}
      {...props}
    >
      {content}
    </Comp>
  );
});
