import { describe, expect, spyOn, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useHover } from "../src/hooks/use-hover";

function TestComponent(props: { enabled?: boolean }) {
  const hover = useHover(props);

  return (
    <div data-testid="hoverable" ref={hover.attach.ref}>
      {hover.hovering.toString()}
    </div>
  );
}

describe("useHover", () => {
  test("default", () => {
    render(<TestComponent enabled />);

    expect(screen.getByTestId("hoverable").textContent).toEqual("false");
  });

  test("disabled", () => {
    render(<TestComponent enabled={false} />);
    const result = screen.getByTestId("hoverable");

    fireEvent.pointerEnter(result);

    expect(result.textContent).toEqual("false");
  });

  test("pointer enter", () => {
    render(<TestComponent />);
    const result = screen.getByTestId("hoverable");

    fireEvent.pointerEnter(result);

    expect(result.textContent).toEqual("true");
  });

  test("pointer leave", () => {
    render(<TestComponent enabled={true} />);
    const result = screen.getByTestId("hoverable");
    fireEvent.pointerEnter(result);

    fireEvent.pointerLeave(result);

    expect(result.textContent).toEqual("false");
  });

  test("enabled change", () => {
    const { rerender } = render(<TestComponent enabled={false} />);
    rerender(<TestComponent enabled={true} />);
    const result = screen.getByTestId("hoverable");

    fireEvent.pointerEnter(result);

    expect(result.textContent).toEqual("true");
  });

  test("enabled change - left while disabled", () => {
    const { rerender } = render(<TestComponent enabled={true} />);
    const result = screen.getByTestId("hoverable");
    fireEvent.pointerEnter(result);
    rerender(<TestComponent enabled={false} />);
    fireEvent.pointerLeave(result);

    rerender(<TestComponent enabled={true} />);

    expect(result.textContent).toEqual("false");
  });

  test("unmount", () => {
    const { unmount } = render(<TestComponent />);
    using removeEventListener = spyOn(screen.getByTestId("hoverable"), "removeEventListener");

    unmount();

    expect(removeEventListener).toHaveBeenCalledWith("pointerenter", expect.any(Function));
    expect(removeEventListener).toHaveBeenCalledWith("pointerleave", expect.any(Function));
  });

  test("mouse events fallback", () => {
    using stack = new DisposableStack();
    const original = window.PointerEvent;
    stack.defer(() => {
      window.PointerEvent = original;
    });
    Reflect.deleteProperty(window, "PointerEvent");
    render(<TestComponent />);
    const result = screen.getByTestId("hoverable");

    fireEvent.mouseEnter(result);

    expect(result.textContent).toEqual("true");

    fireEvent.mouseLeave(result);

    expect(result.textContent).toEqual("false");
  });

  test("server", () => {
    using stack = new DisposableStack();
    const original = globalThis.window;
    stack.defer(() => {
      globalThis.window = original;
    });
    Reflect.deleteProperty(globalThis, "window");

    const html = renderToString(<TestComponent />);

    expect(html).toEqual('<div data-testid="hoverable">false</div>');
  });
});
