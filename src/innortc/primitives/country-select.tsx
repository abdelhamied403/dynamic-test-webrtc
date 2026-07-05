import { forwardRef, type SelectHTMLAttributes } from "react";
import { useDialer } from "../dialer/use-dialer";
import { flagEmoji } from "../countries";
import type { Country } from "../types";
import { Slot } from "./slot";

export interface CountrySelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange"> {
  /** Country options to choose from — supplied by the consumer. */
  options: Country[];
  asChild?: boolean;
}

const keyOf = (c: Country): string => c.iso2 ?? c.dialCode;

/**
 * Country picker bound to the dial composer. Selecting a country prepends its
 * dial code to the composed number. Renders a native <select> of `options` by
 * default; use `asChild` (or your own `children`) to render a custom picker.
 */
export const CountrySelect = forwardRef<HTMLSelectElement, CountrySelectProps>(
  function CountrySelect({ options, asChild, children, ...props }, ref) {
    const { country, setCountry } = useDialer();
    const Comp: any = asChild ? Slot : "select";
    const current = country
      ? keyOf(country)
      : options[0]
        ? keyOf(options[0])
        : "";

    return (
      <Comp
        ref={ref}
        data-softphone-country=""
        value={current}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
          const next = options.find((o) => keyOf(o) === e.target.value);
          if (next) setCountry(next);
        }}
        {...props}
      >
        {children ??
          options.map((o) => (
            <option key={keyOf(o)} value={keyOf(o)}>
              {[o.iso2 ? flagEmoji(o.iso2) : "", o.name, o.dialCode]
                .filter(Boolean)
                .join(" ")}
            </option>
          ))}
      </Comp>
    );
  },
);
