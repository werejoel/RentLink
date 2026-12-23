import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

interface Loaded<T> {
  data: T | null;
  failed: boolean;
  loading: boolean;
  refreshing: boolean;
}

/** Loads when the screen comes into focus and again on `reload`; keeps showing the last data while it refetches. */
export function useLoad<T>(load: () => Promise<T>, enabled = true) {
  const [state, setState] = useState<Loaded<T>>({ data: null, failed: false, loading: enabled, refreshing: false });
  const run = useRef(0);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(
    async (pulled = false) => {
      if (!enabled) return;
      const id = ++run.current;
      setState((s) => ({ ...s, failed: false, loading: s.data === null, refreshing: pulled }));
      try {
        const data = await loader.current();
        if (id === run.current) setState({ data, failed: false, loading: false, refreshing: false });
      } catch {
        if (id === run.current) setState((s) => ({ ...s, failed: s.data === null, loading: false, refreshing: false }));
      }
    },
    [enabled],
  );

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...state, reload, setData: (data: T) => setState((s) => ({ ...s, data })) };
}
