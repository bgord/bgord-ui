import { describe, expect, spyOn, test } from "bun:test";
import { fireEvent, renderHook } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { useShortcuts } from "../src/hooks/use-shortcuts";

const handlers = { k: (_event: KeyboardEvent) => {} };

describe("useKeyboardShortcuts", () => {
  test("happy path", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers));

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("other key", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers));

    fireEvent.keyDown(window, { key: "x", code: "KeyX" });

    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("disabled", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers, { enabled: false }));

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("toggle - disabled", () => {
    using handlerSpy = spyOn(handlers, "k");
    const { rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useShortcuts(handlers, { enabled }),
      { initialProps: { enabled: true } },
    );
    rerender({ enabled: false });

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("toggle - enabled again", () => {
    using handlerSpy = spyOn(handlers, "k");
    const { rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useShortcuts(handlers, { enabled }),
      { initialProps: { enabled: true } },
    );
    rerender({ enabled: false });
    rerender({ enabled: true });

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("cleanup", () => {
    using handlerSpy = spyOn(handlers, "k");
    const { unmount } = renderHook(() => useShortcuts(handlers, { enabled: true }));
    unmount();

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("changed callbacks", () => {
    const old = { k: (_event: KeyboardEvent) => {} };
    const updated = { k: (_event: KeyboardEvent) => {} };
    using oldHandlerSpy = spyOn(old, "k");
    using updatedHandlerSpy = spyOn(updated, "k");
    const { rerender } = renderHook(({ callback }) => useShortcuts({ k: callback }, { enabled: true }), {
      initialProps: { callback: old.k },
    });
    rerender({ callback: updated.k });

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(oldHandlerSpy).not.toHaveBeenCalled();
    expect(updatedHandlerSpy).toHaveBeenCalledTimes(1);
  });

  test("changed callbacks - before effects", () => {
    const old = { k: (_event: KeyboardEvent) => {} };
    const updated = { k: (_event: KeyboardEvent) => {} };
    using oldHandlerSpy = spyOn(old, "k");
    using updatedHandlerSpy = spyOn(updated, "k");
    const { rerender } = renderHook(
      ({ callback, press }) => {
        useShortcuts({ k: callback });
        useLayoutEffect(() => {
          if (press) window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", code: "KeyK" }));
        });
      },
      { initialProps: { callback: old.k, press: false } },
    );

    rerender({ callback: updated.k, press: true });

    expect(oldHandlerSpy).not.toHaveBeenCalled();
    expect(updatedHandlerSpy).toHaveBeenCalledTimes(1);
  });

  test("toggle - enabled before effects", () => {
    using handlerSpy = spyOn(handlers, "k");
    const { rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => {
        useShortcuts(handlers, { enabled });
        useLayoutEffect(() => {
          if (enabled) window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", code: "KeyK" }));
        });
      },
      { initialProps: { enabled: false } },
    );

    rerender({ enabled: true });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("changed keys", () => {
    using handlerSpy = spyOn(handlers, "k");
    const { rerender } = renderHook(({ config }) => useShortcuts(config), {
      initialProps: { config: {} },
    });
    rerender({ config: handlers });

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("ignores the repeated events", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers));

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });
    fireEvent.keyDown(window, { key: "k", code: "KeyK", repeat: true });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("hold - handles the repeated events", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers, { trigger: "hold" }));

    fireEvent.keyDown(window, { key: "k", code: "KeyK" });
    fireEvent.keyDown(window, { key: "k", code: "KeyK", repeat: true });

    expect(handlerSpy).toHaveBeenCalledTimes(2);
  });

  test("handles events from regular elements", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers));

    fireEvent.keyDown(document.body, { key: "k", code: "KeyK" });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("ignores events from form fields", () => {
    using handlerSpy = spyOn(handlers, "k");
    const input = document.createElement("input");
    document.body.append(input);
    renderHook(() => useShortcuts(handlers));

    fireEvent.keyDown(input, { key: "k", code: "KeyK" });
    input.remove();

    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("ignores composition events", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers));

    fireEvent.keyDown(window, { key: "k", code: "KeyK", isComposing: true });

    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("sequence", () => {
    const sequence = { "g i": (_event: KeyboardEvent) => {} };
    using handlerSpy = spyOn(sequence, "g i");
    renderHook(() => useShortcuts(sequence));

    fireEvent.keyDown(window, { key: "g", code: "KeyG" });
    fireEvent.keyDown(window, { key: "i", code: "KeyI" });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("ignores autofill events without a key", () => {
    using handlerSpy = spyOn(handlers, "k");
    renderHook(() => useShortcuts(handlers));

    expect(() => window.dispatchEvent(new Event("keydown"))).not.toThrow();
    expect(handlerSpy).not.toHaveBeenCalled();
  });

  test("changed trigger", () => {
    using handlerSpy = spyOn(handlers, "k");
    const { rerender } = renderHook(
      ({ trigger }: { trigger: "press" | "hold" }) => useShortcuts(handlers, { trigger }),
      { initialProps: { trigger: "press" } },
    );
    rerender({ trigger: "hold" });

    fireEvent.keyDown(window, { key: "k", code: "KeyK", repeat: true });

    expect(handlerSpy).toHaveBeenCalledTimes(1);
  });

  test("ignores keys while a dialog is open", () => {
    using handlerSpy = spyOn(handlers, "k");
    const dialog = document.createElement("dialog");
    document.body.append(dialog);
    renderHook(() => useShortcuts(handlers));

    dialog.showModal();
    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).not.toHaveBeenCalled();

    dialog.close();
    fireEvent.keyDown(window, { key: "k", code: "KeyK" });

    expect(handlerSpy).toHaveBeenCalledTimes(1);

    dialog.remove();
  });
});
