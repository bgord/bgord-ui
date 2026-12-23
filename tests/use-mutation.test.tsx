import { describe, expect, jest, spyOn, test } from "bun:test";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { MutationState, useMutation } from "../src/hooks/use-mutation";

const url = "http://example.com";

describe("useMutation", () => {
  test("idle", () => {
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));

    expect(result.current.state).toEqual(MutationState.idle);
    expect(result.current.error).toEqual(null);
    expect(result.current.isIdle).toEqual(true);
    expect(result.current.isLoading).toEqual(false);
    expect(result.current.isError).toEqual(false);
    expect(result.current.isDone).toEqual(false);
  });

  test("mutate - success", async () => {
    using fetchSpy = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));

    await act(() => result.current.mutate());

    expect(fetchSpy).toHaveBeenCalledWith(url);
    expect(result.current.state).toEqual(MutationState.done);
    expect(result.current.error).toEqual(null);
    expect(result.current.isIdle).toEqual(false);
    expect(result.current.isLoading).toEqual(false);
    expect(result.current.isError).toEqual(false);
    expect(result.current.isDone).toEqual(true);
  });

  test("mutate - success - response", async () => {
    const response = Response.json({});
    using _ = spyOn(global, "fetch").mockResolvedValue(response);
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));

    const returned = await act(() => result.current.mutate());

    expect(returned).toBe(response);
  });

  test("mutate - error - response.ok", async () => {
    using fetchSpy = spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 500 }));
    const onError = jest.fn();
    const form = document.createElement("form");
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url), onError }));

    await act(() => result.current.mutate(form));

    expect(fetchSpy).toHaveBeenCalledWith(url);
    expect(onError).toHaveBeenCalledWith(null, { form });
    expect(result.current.state).toEqual(MutationState.error);
    expect(result.current.error).toEqual(null);
    expect(result.current.isIdle).toEqual(false);
    expect(result.current.isLoading).toEqual(false);
    expect(result.current.isError).toEqual(true);
    expect(result.current.isDone).toEqual(false);
  });

  test("mutate - error", async () => {
    const error = "Failure";
    using fetchSpy = spyOn(global, "fetch").mockRejectedValue(error);
    const onError = jest.fn();
    const form = document.createElement("form");
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url), onError }));

    await act(() => result.current.mutate(form));

    expect(fetchSpy).toHaveBeenCalledWith(url);
    expect(onError).toHaveBeenCalledWith(error, { form });
    expect(result.current.state).toEqual(MutationState.error);
    expect(result.current.error).toEqual(error);
    expect(result.current.isIdle).toEqual(false);
    expect(result.current.isLoading).toEqual(false);
    expect(result.current.isError).toEqual(true);
    expect(result.current.isDone).toEqual(false);
  });

  test("mutate - loading", () => {
    using _ = spyOn(global, "fetch").mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));

    act(() => {
      result.current.mutate();
    });

    expect(result.current.state).toEqual(MutationState.loading);
    expect(result.current.isLoading).toEqual(true);
  });

  test("mutate - after error", async () => {
    using fetchSpy = spyOn(global, "fetch").mockRejectedValue("Failure");
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));
    await act(() => result.current.mutate());

    await act(() => result.current.mutate());

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  test("mutate - autoResetDelayMs", async () => {
    jest.useFakeTimers();
    using _ = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url), autoResetDelayMs: 50 }));
    await act(() => result.current.mutate());
    expect(result.current.state).toEqual(MutationState.done);

    act(() => jest.advanceTimersByTime(100));

    expect(result.current.state).toEqual(MutationState.idle);
  });

  test("mutate - no autoResetDelayMs", async () => {
    jest.useFakeTimers();
    using _ = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));
    await act(() => result.current.mutate());

    act(() => jest.advanceTimersByTime(50));

    expect(result.current.state).toEqual(MutationState.done);
  });

  test("handleSubmit", async () => {
    using _ = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    const onSuccess = jest.fn();
    const form = document.createElement("form");
    const event = {
      preventDefault: jest.fn(),
      currentTarget: form,
    } as unknown as React.SubmitEvent<HTMLFormElement>;
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url), onSuccess }));

    await act(() => result.current.handleSubmit(event));

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith(expect.any(Response), { form });
  });

  test("reset", async () => {
    using _ = spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 500 }));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));
    await act(() => result.current.mutate());

    act(() => result.current.reset());

    expect(result.current.state).toEqual(MutationState.idle);
    expect(result.current.error).toEqual(null);
    expect(result.current.isIdle).toEqual(true);
    expect(result.current.isLoading).toEqual(false);
    expect(result.current.isError).toEqual(false);
    expect(result.current.isDone).toEqual(false);
  });

  test("mutate - concurrent calls", async () => {
    using fetchSpy = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));

    await act(() => Promise.all([result.current.mutate(), result.current.mutate()]));

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  test("mutate - during onSuccess", async () => {
    using fetchSpy = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    const onSuccess = jest.fn();
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url), onSuccess }));
    onSuccess.mockImplementationOnce(async () => {
      await result.current.mutate();
    });

    await act(() => result.current.mutate());

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  test("mutate - after reset during loading", async () => {
    using fetchSpy = spyOn(global, "fetch").mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useMutation({ perform: () => fetch(url) }));
    act(() => {
      result.current.mutate();
    });
    act(() => result.current.reset());

    act(() => {
      result.current.mutate();
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  test("mutate - finished after reset", async () => {
    const pending = Promise.withResolvers<Response>();
    const { result } = renderHook(() => useMutation({ perform: () => pending.promise }));
    act(() => {
      result.current.mutate();
    });
    act(() => result.current.reset());

    await act(async () => pending.resolve(Response.json({})));

    expect(result.current.state).toEqual(MutationState.idle);
  });

  test("mutate - finished after reset - newer mutation", async () => {
    const pending = Promise.withResolvers<Response>();
    const perform = jest
      .fn()
      .mockReturnValueOnce(pending.promise)
      .mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useMutation({ perform }));
    act(() => {
      result.current.mutate();
    });
    act(() => result.current.reset());
    act(() => {
      result.current.mutate();
    });
    await act(async () => pending.resolve(Response.json({})));

    act(() => {
      result.current.mutate();
    });

    expect(perform).toHaveBeenCalledTimes(2);
    expect(result.current.state).toEqual(MutationState.loading);
  });

  test("mutate - autoResetDelayMs - newer mutation", async () => {
    jest.useFakeTimers();
    const perform = jest
      .fn()
      .mockResolvedValueOnce(Response.json({}))
      .mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useMutation({ perform, autoResetDelayMs: 50 }));
    await act(() => result.current.mutate());
    act(() => {
      result.current.mutate();
    });

    act(() => jest.advanceTimersByTime(100));

    expect(result.current.state).toEqual(MutationState.loading);
  });

  test("mutate - error - onError throws", async () => {
    const onError = jest.fn().mockRejectedValue(new Error("Failure"));
    const perform = async () => new Response(null, { status: 500 });
    const { result } = renderHook(() => useMutation({ perform, onError }));

    await act(async () => {
      await expect(async () => result.current.mutate()).toThrow("Failure");
    });

    expect(onError).toHaveBeenCalledTimes(1);
  });

  test("mutate - error - onSuccess throws", async () => {
    const onError = jest.fn();
    const error = new Error("Failure");
    const onSuccess = jest.fn().mockRejectedValue(error);
    const { result } = renderHook(() =>
      useMutation({ perform: async () => Response.json({}), onSuccess, onError }),
    );

    await act(() => result.current.mutate());

    expect(onError).toHaveBeenCalledWith(error, { form: undefined });
    expect(result.current.state).toEqual(MutationState.error);
  });

  test("integration - success", async () => {
    using _ = spyOn(global, "fetch").mockResolvedValue(Response.json({}));
    function Testcase() {
      const mutation = useMutation({ perform: () => fetch(url) });

      return (
        <form onSubmit={mutation.handleSubmit}>
          <button type="submit">Send</button>
          {mutation.isIdle && <output>Fill the form</output>}
          {mutation.isDone && <output>Success</output>}
        </form>
      );
    }

    render(<Testcase />);

    expect(document.body.contains(screen.getByText("Fill the form"))).toEqual(true);

    await act(async () => fireEvent.click(screen.getByText("Send")));

    expect(document.body.contains(screen.getByText("Success"))).toEqual(true);
  });

  test("integration - error", async () => {
    using _ = spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 500 }));
    function Testcase() {
      const mutation = useMutation({ perform: () => fetch(url) });

      return (
        <form onSubmit={mutation.handleSubmit}>
          <button type="submit">Send</button>
          {mutation.isIdle && <output>Fill the form</output>}
          {mutation.isError && <output>Error</output>}
        </form>
      );
    }

    render(<Testcase />);

    expect(document.body.contains(screen.getByText("Fill the form"))).toEqual(true);

    await act(async () => fireEvent.click(screen.getByText("Send")));

    expect(document.body.contains(screen.getByText("Error"))).toEqual(true);
  });
});
