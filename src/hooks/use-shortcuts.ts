import { useEffect, useLayoutEffect, useRef } from "react";
import { Shortcut } from "../services/shortcut";

type UseShortcutsConfigType = Record<string, (event: KeyboardEvent) => void>;

type UseShortcutsOptionsType = { enabled?: boolean; trigger?: "press" | "hold" };

function isTyping(event: KeyboardEvent): boolean {
  return (
    event.isComposing ||
    (event.target instanceof Element && event.target.matches("[contenteditable],input,select,textarea"))
  );
}

function isDialogOpen(): boolean {
  return document.querySelector("dialog[open]") !== null;
}

export function useShortcuts(config: UseShortcutsConfigType, options?: UseShortcutsOptionsType): void {
  const enabled = options?.enabled ?? true;
  const trigger = options?.trigger;
  const latest = useRef({ config, enabled });
  const keys = JSON.stringify(Object.keys(config));

  useLayoutEffect(() => {
    latest.current = { config, enabled };
  });

  useEffect(() => {
    const shortcuts = (JSON.parse(keys) as Array<string>).map((key) => ({
      key,
      shortcut: new Shortcut(key),
    }));

    const onKeyDown = (event: KeyboardEvent) => {
      // Browser autofill dispatches keydown events without a key
      if (!event.key || isTyping(event) || isDialogOpen()) return;
      if (event.repeat && trigger !== "hold") return;

      for (const { key, shortcut } of shortcuts) {
        if (shortcut.advance(event) && latest.current.enabled) latest.current.config[key]?.(event);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keys, trigger]);
}
