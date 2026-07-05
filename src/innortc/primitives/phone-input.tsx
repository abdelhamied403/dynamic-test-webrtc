import { forwardRef, type InputHTMLAttributes } from "react";
import { useDialer } from "../dialer/use-dialer";
import { Slot } from "./slot";

export interface PhoneInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value"> {
  /** Render onto the child element instead of an <input>. */
  asChild?: boolean;
}

/** A controlled input bound to the shared dial composer. */
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  function PhoneInput({ asChild, onChange, ...props }, ref) {
    const dialer = useDialer();
    const Comp: any = asChild ? Slot : "input";

    return (
      <Comp
        ref={ref}
        data-softphone-input=""
        inputMode="tel"
        value={dialer.number}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          onChange?.(e);
          dialer.setNumber(e.target.value);
        }}
        {...props}
      />
    );
  },
);
