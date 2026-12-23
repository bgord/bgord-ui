import { type RefObject, useEffect } from "react";

export function useClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: (e: MouseEvent | TouchEvent) => void,
): void {
  useEffect(() => {
    function listener(event: MouseEvent | TouchEvent) {
      const element = ref.current;

      if (!element) return;

      // A click on the dialog backdrop targets the dialog itself, only the coordinates tell them apart
      if (event.target === element) {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        const point = event instanceof MouseEvent ? event : event.touches[0];

        const inside =
          point &&
          point.clientX >= left &&
          point.clientX <= right &&
          point.clientY >= top &&
          point.clientY <= bottom;

        if (inside) return;
      } else if (element.contains(event.target as Node)) return;

      handler(event);
    }

    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);

    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref, handler]);
}
