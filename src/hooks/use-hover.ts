import { useCallback, useState } from "react";

type UseHoverConfigType = { enabled?: boolean };

export type UseHoverReturnType<T extends HTMLElement> = {
  attach: { ref: React.RefCallback<T | null> };
  hovering: boolean;
};

export function useHover<T extends HTMLElement = HTMLElement>(
  config?: UseHoverConfigType,
): UseHoverReturnType<T> {
  const enabled = config?.enabled ?? true;
  const [hovering, setHovering] = useState(false);

  const ref = useCallback((node: T | null) => {
    if (!node) return;

    const pointer = "PointerEvent" in window ? "pointer" : "mouse";
    const enter = () => setHovering(true);
    const leave = () => setHovering(false);

    node.addEventListener(`${pointer}enter`, enter);
    node.addEventListener(`${pointer}leave`, leave);

    return () => {
      node.removeEventListener(`${pointer}enter`, enter);
      node.removeEventListener(`${pointer}leave`, leave);
    };
  }, []);

  return { attach: { ref }, hovering: hovering && enabled };
}
