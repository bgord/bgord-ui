import { describe, expect, test } from "bun:test";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useDateField } from "../src/hooks/use-date-field";
import * as mocks from "./mocks";

function Testcase(props: { defaultValue?: string }) {
  return useDateField({ name: "field", ...props }).input.props.value;
}

describe("useDateField", () => {
  test("idle", () => {
    const { result } = renderHook(() => useDateField({ name: "field" }));

    expect(result.current.defaultValue).toEqual(undefined);
    expect(result.current.value).toEqual(undefined);
    expect(result.current.label).toEqual({ props: { htmlFor: "field" } });
    expect(result.current.input.props.id).toEqual("field");
    expect(result.current.input.props.name).toEqual("field");
    expect(result.current.input.props.value).toEqual("");
    expect(result.current.changed).toEqual(false);
    expect(result.current.unchanged).toEqual(true);
    expect(result.current.empty).toEqual(true);
  });

  test("idle - defaultValue", () => {
    const defaultValue = "2025-01-01";
    const { result } = renderHook(() => useDateField({ name: "field", defaultValue }));

    expect(result.current.defaultValue).toEqual(defaultValue);
    expect(result.current.value).toEqual(defaultValue);
    expect(result.current.input.props.value).toEqual(defaultValue);
    expect(result.current.changed).toEqual(false);
    expect(result.current.unchanged).toEqual(true);
    expect(result.current.empty).toEqual(false);
  });

  test("server", () => {
    const html = renderToString(<Testcase />);

    expect(html).toEqual("");
  });

  test("server - defaultValue", () => {
    const html = renderToString(<Testcase defaultValue="2025-01-01" />);

    expect(html).toEqual("2025-01-01");
  });

  test("defaultValue change", () => {
    const { result, rerender } = renderHook(
      ({ defaultValue }) => useDateField({ name: "field", defaultValue }),
      { initialProps: { defaultValue: "2025-01-01" } },
    );

    act(() => rerender({ defaultValue: "2025-02-02" }));

    expect(result.current.defaultValue).toEqual("2025-02-02");
    expect(result.current.value).toEqual("2025-02-02");
    expect(result.current.input.props.value).toEqual("2025-02-02");
    expect(result.current.unchanged).toEqual(true);
  });

  test("handleChange", () => {
    const value = "2025-01-01";
    const { result } = renderHook(() => useDateField({ name: "field" }));

    act(() => result.current.handleChange(mocks.changeEvent({ value })));

    expect(result.current.defaultValue).toEqual(undefined);
    expect(result.current.value).toEqual(value);
    expect(result.current.input.props.value).toEqual(value);
    expect(result.current.changed).toEqual(true);
    expect(result.current.unchanged).toEqual(false);
    expect(result.current.empty).toEqual(false);
  });

  test("clear", () => {
    const value = "2025-01-01";
    const { result } = renderHook(() => useDateField({ name: "field" }));
    act(() => result.current.handleChange(mocks.changeEvent({ value })));

    act(() => result.current.clear());

    expect(result.current.defaultValue).toEqual(undefined);
    expect(result.current.value).toEqual(undefined);
    expect(result.current.input.props.value).toEqual("");
    expect(result.current.changed).toEqual(false);
    expect(result.current.unchanged).toEqual(true);
    expect(result.current.empty).toEqual(true);
  });

  test("handleChange - invalid format", () => {
    const invalid = "2025/01/01";
    const { result } = renderHook(() => useDateField({ name: "field" }));

    act(() => result.current.handleChange(mocks.changeEvent({ value: invalid })));

    expect(result.current.value).toEqual(undefined);
    expect(result.current.input.props.value).toEqual(invalid);
  });

  test("handleChange - invalid format - prefix", () => {
    const invalid = "x2025-01-01";
    const { result } = renderHook(() => useDateField({ name: "field" }));

    act(() => result.current.handleChange(mocks.changeEvent({ value: invalid })));

    expect(result.current.value).toEqual(undefined);
    expect(result.current.input.props.value).toEqual(invalid);
  });

  test("handleChange - invalid format - suffix", () => {
    const invalid = "2025-01-01x";
    const { result } = renderHook(() => useDateField({ name: "field" }));

    act(() => result.current.handleChange(mocks.changeEvent({ value: invalid })));

    expect(result.current.value).toEqual(undefined);
    expect(result.current.input.props.value).toEqual(invalid);
  });

  test("handleChange - empty", () => {
    const { result } = renderHook(() => useDateField({ name: "field", defaultValue: "2025-01-01" }));

    act(() => result.current.handleChange(mocks.changeEvent({ value: "" })));

    expect(result.current.value).toEqual(undefined);
    expect(result.current.input.props.value).toEqual("");
  });

  test("handleChange - not valid", () => {
    const value = "2025-01-01";
    const { result } = renderHook(() => useDateField({ name: "field" }));

    act(() => result.current.handleChange(mocks.changeEvent({ value, valid: false })));

    expect(result.current.value).toEqual(undefined);
    expect(result.current.input.props.value).toEqual(value);
  });

  test("integration", () => {
    const value = "2025-01-01";

    function Testcase() {
      const field = useDateField({ name: "field" });

      return (
        <div>
          <label {...field.label.props}>
            <input data-testid="field" type="date" {...field.input.props} />
          </label>

          <button onClick={field.clear} type="button">
            Clear
          </button>
        </div>
      );
    }
    render(<Testcase />);

    const input = screen.getByTestId<HTMLInputElement>("field");

    expect(input.value).toEqual("");

    // handleChange/clear
    fireEvent.change(input, { target: { value } });

    expect(input.value).toEqual(value);

    fireEvent.click(screen.getByText("Clear"));

    expect(input.value).toEqual("");

    // Typing
    fireEvent.change(input, { target: { value: "2" } });

    expect(input.value).toEqual("");

    fireEvent.change(input, { target: { value: "2025-01-01" } });

    expect(input.value).toEqual("2025-01-01");
  });
});
