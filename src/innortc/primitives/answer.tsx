import { forwardRef, type ButtonHTMLAttributes } from "react";
import { useSoftphone } from "../engine/use-softphone";
import { Slot } from "./slot";

export interface AnswerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

/** Answers the incoming call. */
export const Answer = forwardRef<HTMLButtonElement, AnswerProps>(function Answer(
  { asChild, onClick, children, ...props },
  ref,
) {
  const { answer } = useSoftphone();
  const Comp: any = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : "button"}
      data-softphone-answer=""
      onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(e);
        answer();
      }}
      {...props}
    >
      {children ?? "Answer"}
    </Comp>
  );
});
