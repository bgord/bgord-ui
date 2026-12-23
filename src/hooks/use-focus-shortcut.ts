import { type Ref, useRef } from "react";
import { useShortcuts } from "./use-shortcuts";

export function useFocusKeyboardShortcut<T extends HTMLElement = HTMLInputElement>(
  shortcut: string,
): { ref: Ref<T> } {
  const ref = useRef<T>(null);

  useShortcuts({ [shortcut]: () => ref.current?.focus() });

  return { ref };
}
