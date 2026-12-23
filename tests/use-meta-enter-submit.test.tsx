import { describe, expect, jest, test } from "bun:test";
import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useMetaEnterSubmit } from "../src/hooks/use-meta-enter-submit";

function TestComponent(props: React.JSX.IntrinsicElements["form"]) {
  const metaEnterSubmit = useMetaEnterSubmit();

  return (
    <form {...props}>
      <textarea {...metaEnterSubmit} data-testid="textarea" />
    </form>
  );
}

describe("useMetaEnterSubmit", () => {
  test("happy path", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    const notPrevented = fireEvent.keyDown(result, { key: "Enter", metaKey: true });

    expect(notPrevented).toEqual(false);
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  test("happy path - ctrl", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    fireEvent.keyDown(result, { key: "Enter", ctrlKey: true });

    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  test("enter without meta", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    fireEvent.keyDown(result, { key: "Enter" });

    expect(submitSpy).not.toHaveBeenCalled();
  });

  test("meta without enter", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    fireEvent.keyDown(result, { metaKey: true });

    expect(submitSpy).not.toHaveBeenCalled();
  });

  test("ctrl without enter", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    fireEvent.keyDown(result, { ctrlKey: true });

    expect(submitSpy).not.toHaveBeenCalled();
  });

  test("ignores shift", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    fireEvent.keyDown(result, { key: "Enter", shiftKey: true });

    expect(submitSpy).not.toHaveBeenCalled();
  });

  test("ignores alt", () => {
    const submitSpy = jest.fn();
    render(<TestComponent onSubmit={submitSpy} />);
    const result = screen.getByTestId("textarea");

    fireEvent.keyDown(result, { key: "Enter", altKey: true });

    expect(submitSpy).not.toHaveBeenCalled();
  });

  test("onKeyDown handler keeps the identity", () => {
    const { result, rerender } = renderHook(() => useMetaEnterSubmit());
    const { onKeyDown } = result.current;

    rerender();

    expect(result.current.onKeyDown).toBe(onKeyDown);
  });
});
