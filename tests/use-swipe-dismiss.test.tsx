import { describe, expect, jest, spyOn, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { useSwipeDismiss } from "../src/hooks/use-swipe-dismiss";

function Sheet(props: { onDismiss: () => void; enabled?: boolean }) {
  const swipe = useSwipeDismiss(props);

  return (
    <dialog data-testid="sheet" open>
      <div data-testid="handle" {...swipe} />
    </dialog>
  );
}

describe("useSwipeDismiss", () => {
  test("follows the pointer", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 160 });

    expect(sheet.style.translate).toEqual("0 60px");
    expect(sheet.style.transition).toEqual("none");
  });

  test("captures the pointer", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    spies.use(spyOn(performance, "now").mockReturnValue(0));
    render(<Sheet onDismiss={jest.fn()} />);
    const handle = screen.getByTestId("handle");
    const setPointerCapture = jest.fn();
    Object.defineProperty(handle, "setPointerCapture", { value: setPointerCapture });

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true, pointerId: 7 });

    expect(setPointerCapture).toHaveBeenCalledWith(7);
  });

  test("ignores dragging up", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 40 });

    expect(sheet.style.translate).toEqual("0 0px");
  });

  test("dismisses past the threshold", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");
    Object.defineProperty(handle, "setPointerCapture", { value: undefined });
    Object.defineProperty(handle, "releasePointerCapture", { value: undefined });

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 260 });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 260 });

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(sheet.style.translate).toEqual("");
  });

  test("dismisses on a flick", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(100));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    Object.defineProperty(screen.getByTestId("sheet"), "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 160 });
    now.mockReturnValue(150);
    fireEvent.pointerUp(handle, { clientY: 160 });

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  test("springs back below the threshold", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 220 });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 220 });

    expect(onDismiss).not.toHaveBeenCalled();
    expect(sheet.style.translate).toEqual("");
  });

  test("springs back at the flick velocity", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 150 });
    now.mockReturnValue(100);
    fireEvent.pointerUp(handle, { clientY: 150 });

    expect(onDismiss).not.toHaveBeenCalled();
    expect(sheet.style.translate).toEqual("");
  });

  test("springs back on cancel", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 300 });
    fireEvent.pointerCancel(handle);

    expect(onDismiss).not.toHaveBeenCalled();
    expect(sheet.style.translate).toEqual("");
  });

  test("animates out before dismissing", () => {
    using spies = new DisposableStack();
    const matchMedia = spies.use(
      spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList),
    );
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const animate = spies.use(spyOn(sheet, "animate"));
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 260 });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 260 });

    expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(animate).toHaveBeenCalledWith([{ translate: "0 160px" }, { translate: "0 100%" }], {
      duration: 200,
      easing: "ease-out",
    });
    expect(sheet.style.translate).toEqual("0 100%");
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test("dismisses after animating out", async () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");
    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 260 });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 260 });
    const [animation] = sheet.getAnimations();

    animation?.finish();
    await animation?.finished;

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(sheet.style.translate).toEqual("");
  });

  test("animates back before resetting", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const animate = spies.use(spyOn(sheet, "animate"));
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 100 });

    expect(animate.mock.calls[0]?.[0]).toEqual([{ translate: "0 0px" }, { translate: "0 0px" }]);
    expect(sheet.style.translate).toEqual("0 0px");
  });

  test("resets after animating back", async () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");
    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 160 });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 160 });
    const [animation] = sheet.getAnimations();

    animation?.finish();
    await animation?.finished;

    expect(sheet.style.translate).toEqual("");
    expect(sheet.style.transition).toEqual("");
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test("animation cancelled by a new drag", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");
    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 260 });
    now.mockReturnValue(1000);
    fireEvent.pointerUp(handle, { clientY: 260 });
    const [animation] = sheet.getAnimations();

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });

    expect(animation?.playState).toEqual("idle");
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test("disabled", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    const now = spies.use(spyOn(performance, "now").mockReturnValue(0));
    const onDismiss = jest.fn();
    render(<Sheet enabled={false} onDismiss={onDismiss} />);
    const sheet = screen.getByTestId("sheet");
    Object.defineProperty(sheet, "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    fireEvent.pointerDown(handle, { clientY: 100, isPrimary: true });
    fireEvent.pointerMove(handle, { clientY: 300 });
    now.mockReturnValue(50);
    fireEvent.pointerUp(handle, { clientY: 300 });

    expect(onDismiss).not.toHaveBeenCalled();
    expect(sheet.style.translate).toEqual("");
    expect(handle.style.touchAction).toEqual("");
  });

  test("enabled - handle style", () => {
    using spies = new DisposableStack();
    spies.use(spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList));
    spies.use(spyOn(performance, "now").mockReturnValue(0));
    render(<Sheet onDismiss={jest.fn()} />);
    Object.defineProperty(screen.getByTestId("sheet"), "offsetHeight", { value: 400 });
    const handle = screen.getByTestId("handle");

    expect(handle.style.touchAction).toEqual("none");
    expect(handle.style.userSelect).toEqual("none");
  });
});
