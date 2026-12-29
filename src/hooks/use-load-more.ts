import { useEffect, useRef, useState } from "react";

export enum LoadMoreState {
  idle = "idle",
  loading = "loading",
  error = "error",
}

export type LoadMorePageType<Entry, Cursor> = { entries: ReadonlyArray<Entry>; next: Cursor | null };

type UseLoadMoreOptions<Entry, Cursor> = {
  key: unknown;
  first?: LoadMorePageType<Entry, Cursor>;
  load: (cursor: Cursor | undefined) => Promise<LoadMorePageType<Entry, Cursor> | null>;
  memory?: string;
};

export type UseLoadMoreReturnType<Entry, Cursor> = {
  entries: ReadonlyArray<Entry>;
  next: Cursor | null;
  state: LoadMoreState;
  more: () => Promise<void>;
};

type LoadMoreList<Entry, Cursor> = {
  hash: string;
  first: LoadMorePageType<Entry, Cursor> | undefined;
  pages: ReadonlyArray<LoadMorePageType<Entry, Cursor>>;
  state: LoadMoreState;
};

const LoadMoreMemory = {
  lists: new Map<string, ReadonlyArray<unknown>>(),
  id: (memory: string, hash: string) => JSON.stringify([memory, hash]),
  recall<Page>(memory: string | undefined, hash: string) {
    if (memory === undefined) return;
    return LoadMoreMemory.lists.get(LoadMoreMemory.id(memory, hash)) as ReadonlyArray<Page> | undefined;
  },
  remember(memory: string, hash: string, pages: ReadonlyArray<unknown>) {
    const id = LoadMoreMemory.id(memory, hash);

    if (pages.length > 1) LoadMoreMemory.lists.set(id, pages);
    else LoadMoreMemory.lists.delete(id);
  },
};

const initial = <Entry, Cursor>(
  hash: string,
  first: LoadMorePageType<Entry, Cursor> | undefined,
  memory: string | undefined,
): LoadMoreList<Entry, Cursor> => {
  const pages = LoadMoreMemory.recall<LoadMorePageType<Entry, Cursor>>(memory, hash);

  // The remembered first page differs from a reloaded one, which triggers the refresh
  if (pages) return { hash, first: pages[0], pages, state: LoadMoreState.idle };
  return { hash, first, pages: first ? [first] : [], state: LoadMoreState.idle };
};

export function useLoadMore<Entry, Cursor>(
  options: UseLoadMoreOptions<Entry, Cursor>,
): UseLoadMoreReturnType<Entry, Cursor> {
  const hash = JSON.stringify(options.key);
  const [list, setList] = useState(() => initial(hash, options.first, options.memory));
  const pending = useRef(false);
  const token = useRef(0);

  if (list.hash !== hash) setList(initial(hash, options.first, options.memory));

  const start = (state: LoadMoreList<Entry, Cursor>) => {
    pending.current = true;
    setList({ ...state, state: LoadMoreState.loading });

    return ++token.current;
  };

  const settle = (
    started: number,
    update: (current: LoadMoreList<Entry, Cursor>) => LoadMoreList<Entry, Cursor>,
  ) => {
    if (started !== token.current) return;

    pending.current = false;
    setList(update);
  };

  useEffect(() => {
    token.current++;
    pending.current = false;
  }, [hash]);

  useEffect(() => {
    if (list.hash !== hash || list.first === options.first || !options.first) return;

    const first = options.first;
    const count = list.pages.length;
    const started = start({ ...list, first });

    void (async () => {
      try {
        const pages = [first];
        let cursor = first.next;

        while (pages.length < count && cursor !== null) {
          const page = await options.load(cursor);
          if (!page) throw new Error("useLoadMore refresh failed");

          pages.push(page);
          cursor = page.next;
        }

        settle(started, (current) => ({ ...current, pages, state: LoadMoreState.idle }));
      } catch {
        settle(started, (current) => ({ ...current, state: LoadMoreState.error }));
      }
    })();
  }, [options.first, hash]);

  useEffect(() => {
    if (options.memory !== undefined) LoadMoreMemory.remember(options.memory, list.hash, list.pages);
  }, [options.memory, list.hash, list.pages]);

  const last = list.pages.at(-1);
  const next = last ? last.next : null;

  const more = async () => {
    if (pending.current || last?.next === null) return;

    const started = start(list);

    try {
      const page = await options.load(last?.next ?? undefined);
      if (!page) throw new Error("useLoadMore load failed");

      settle(started, (current) => ({
        ...current,
        pages: [...current.pages, page],
        state: LoadMoreState.idle,
      }));
    } catch {
      settle(started, (current) => ({ ...current, state: LoadMoreState.error }));
    }
  };

  return { entries: list.pages.flatMap((page) => page.entries), next, state: list.state, more };
}
