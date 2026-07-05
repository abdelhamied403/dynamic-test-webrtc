import { forwardRef, type SelectHTMLAttributes } from "react";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface CallerIdSelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  asChild?: boolean;
}

/**
 * Outbound caller-ID picker bound to the engine. With no children it renders an
 * <option> per available caller ID.
 */
export const CallerIdSelect = forwardRef<HTMLSelectElement, CallerIdSelectProps>(
  function CallerIdSelect({ asChild, onChange, children, ...props }, ref) {
    const { callerIds, selectedCallerId, setSelectedCallerId } = useSoftphone();
    const Comp: any = asChild ? Slot : "select";

    return (
      <Comp
        ref={ref}
        data-softphone-caller-id=""
        value={selectedCallerId ?? ""}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
          onChange?.(e);
          setSelectedCallerId(e.target.value);
        }}
        {...props}
      >
        {children ??
          callerIds.map((c) => (
            <option key={c.e164} value={c.e164}>
              {c.label ?? c.e164}
            </option>
          ))}
      </Comp>
    );
  },
);
