import { useReducer, useRef } from "react";

export enum MutationState {
  idle = "idle",
  loading = "loading",
  error = "error",
  done = "done",
}

type MutationErrorType = unknown;

type MutationContextType = { form?: HTMLFormElement };

type UseMutationOptions = {
  perform: () => Promise<Response>;
  onSuccess?: (response: Response, context: MutationContextType) => void | Promise<void>;
  onError?: (error: MutationErrorType, context: MutationContextType) => void | Promise<void>;
  autoResetDelayMs?: number;
};

export type UseMutationReturnType = {
  state: MutationState;
  error: MutationErrorType;
  isIdle: boolean;
  isLoading: boolean;
  isError: boolean;
  isDone: boolean;
  mutate: (formElement?: HTMLFormElement) => Promise<Response | undefined>;
  handleSubmit: React.SubmitEventHandler<HTMLFormElement>;
  reset: () => void;
};

type MutationActionType =
  { type: "START" } | { type: "ERROR"; error: MutationErrorType } | { type: "DONE" } | { type: "RESET" };

function mutationReducer(
  _state: { state: MutationState; error: MutationErrorType },
  action: MutationActionType,
) {
  if (action.type === "START") return { state: MutationState.loading, error: null };
  if (action.type === "ERROR") return { state: MutationState.error, error: action.error };
  if (action.type === "DONE") return { state: MutationState.done, error: null };
  return { state: MutationState.idle, error: null };
}

export function useMutation(options: UseMutationOptions): UseMutationReturnType {
  const [mutation, dispatch] = useReducer(mutationReducer, { state: MutationState.idle, error: null });
  const pending = useRef(false);
  const token = useRef(0);

  const mutate = async (form?: HTMLFormElement) => {
    if (pending.current) return;

    const started = ++token.current;

    // A reset or a newer mutation takes over the state
    const settle = (action: MutationActionType) => {
      if (started !== token.current) return;

      pending.current = false;
      dispatch(action);
    };

    pending.current = true;
    dispatch({ type: "START" });

    let failure: MutationErrorType = null;

    try {
      const response = await options.perform();

      if (response.ok) {
        settle({ type: "DONE" });
        await options.onSuccess?.(response, { form });

        if (options.autoResetDelayMs) {
          setTimeout(() => settle({ type: "RESET" }), options.autoResetDelayMs);
        }

        return response;
      }
    } catch (error) {
      failure = error;
    }

    settle({ type: "ERROR", error: failure });
    await options.onError?.(failure, { form });
    return;
  };

  const handleSubmit: React.SubmitEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    await mutate(event.currentTarget);
  };

  return {
    state: mutation.state,
    error: mutation.error,
    isIdle: mutation.state === MutationState.idle,
    isLoading: mutation.state === MutationState.loading,
    isError: mutation.state === MutationState.error,
    isDone: mutation.state === MutationState.done,
    mutate,
    handleSubmit,
    reset: () => {
      token.current++;
      pending.current = false;
      dispatch({ type: "RESET" });
    },
  };
}
