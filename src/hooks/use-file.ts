import { useEffect, useState } from "react";

type UseFileNameType = string;

declare const FileConstraints: unique symbol;

export type UseFileConfigType = {
  readonly mimeTypes: ReadonlyArray<string>;
  readonly maxSizeBytes: number;
  readonly [FileConstraints]: true;
};

export enum UseFileState {
  idle = "idle",
  selected = "selected",
  error = "error",
}

type UseFileLabelType = { props: { htmlFor: UseFileNameType } };
type UseFileInputType = {
  props: {
    id: UseFileNameType;
    name: UseFileNameType;
    multiple: false;
    accept: React.JSX.IntrinsicElements["input"]["accept"];
  };
  key: React.Key;
};
type UseFileActionsType = {
  selectFile(event: React.ChangeEvent<HTMLInputElement>): File | undefined;
  clearFile: VoidFunction;
};

type UseFileShared = {
  actions: UseFileActionsType;
  input: UseFileInputType;
  label: UseFileLabelType;
  matches: (states: ReadonlyArray<UseFileState>) => boolean;
};

type UseFileIdle = UseFileShared & {
  data: null;
  isError: false;
  isIdle: true;
  isSelected: false;
  state: UseFileState.idle;
};

type UseFileSelected = UseFileShared & {
  data: File;
  isError: false;
  isIdle: false;
  isSelected: true;
  preview: ReturnType<typeof URL.createObjectURL> | undefined;
  state: UseFileState.selected;
};

type UseFileError = UseFileShared & {
  data: null;
  isError: true;
  isIdle: false;
  isSelected: false;
  state: UseFileState.error;
};

export type UseFileReturnType = UseFileIdle | UseFileSelected | UseFileError;

export function useFile(name: UseFileNameType, config: UseFileConfigType): UseFileReturnType {
  const [key, setKey] = useState(0);
  const [state, setState] = useState<UseFileState>(UseFileState.idle);
  const [file, setFile] = useState<File | null>(null);

  function selectFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];

    if (!file) return;

    if (file.size > config.maxSizeBytes || !config.mimeTypes.includes(file.type)) {
      setState(UseFileState.error);
      return;
    }

    setFile(file);
    setState(UseFileState.selected);

    return file;
  }

  function clearFile() {
    setKey((key) => key + 1);
    setFile(null);
    setState(UseFileState.idle);
  }

  const [preview, setPreview] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!file) {
      setPreview(undefined);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  function matches(states: ReadonlyArray<UseFileState>) {
    return states.includes(state);
  }

  const props = {
    actions: { selectFile, clearFile },
    input: { props: { id: name, name, multiple: false, accept: config.mimeTypes.join(",") }, key },
    label: { props: { htmlFor: name } },
    matches,
  } as const;

  if (state === UseFileState.idle) {
    return { data: null, isError: false, isIdle: true, isSelected: false, state, ...props };
  }

  if (state === UseFileState.selected) {
    return { data: file as File, isError: false, isIdle: false, isSelected: true, preview, state, ...props };
  }

  return { data: null, isError: true, isIdle: false, isSelected: false, state, ...props };
}
