import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type HTMLAttributes,
  type ReactElement,
  type Ref,
} from "react";

type AnyProps = Record<string, unknown>;

function composeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref && typeof ref === "object")
        (ref as { current: T | null }).current = node;
    }
  };
}

function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...childProps };
  for (const key in slotProps) {
    const slotValue = slotProps[key];
    const childValue = childProps[key];
    if (/^on[A-Z]/.test(key)) {
      // Chain event handlers (child's runs after the slot's).
      if (slotValue && childValue) {
        merged[key] = (...args: unknown[]) => {
          (childValue as (...a: unknown[]) => void)(...args);
          (slotValue as (...a: unknown[]) => void)(...args);
        };
      } else {
        merged[key] = slotValue ?? childValue;
      }
    } else if (key === "className") {
      merged[key] = [slotValue, childValue].filter(Boolean).join(" ");
    } else if (key === "style") {
      merged[key] = { ...(slotValue as object), ...(childValue as object) };
    } else {
      merged[key] = slotValue !== undefined ? slotValue : childValue;
    }
  }
  return merged;
}

/**
 * Renders its props onto a single child element (Radix-style `asChild`),
 * merging className/style/handlers and composing refs.
 */
export const Slot = forwardRef<HTMLElement, HTMLAttributes<HTMLElement>>(
  function Slot({ children, ...slotProps }, ref) {
    const child = Children.only(children) as ReactElement<AnyProps>;
    if (!isValidElement(child)) return null;
    const childRef = (child as unknown as { ref?: Ref<HTMLElement> }).ref;
    return cloneElement(child, {
      ...mergeProps(slotProps as AnyProps, child.props as AnyProps),
      ref: ref ? composeRefs(ref, childRef) : childRef,
    } as AnyProps);
  },
);
