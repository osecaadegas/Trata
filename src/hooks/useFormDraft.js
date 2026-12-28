import { useCallback, useEffect, useRef, useState } from "react";
import {
  draftKey,
  readDraft,
  writeDraft,
  removeDraft,
  readDraftFiles,
  writeDraftFiles,
  removeDraftFiles,
} from "../lib/form-drafts.mjs";

export function useFormDraft({ userId, scope, record = "new", initialValue }) {
  const key = draftKey(userId, scope, record);
  const initialRef = useRef();
  if (!initialRef.current || initialRef.current.key !== key)
    initialRef.current = {
      key,
      value: typeof initialValue === "function" ? initialValue() : initialValue,
    };
  const initial = initialRef.current.value;
  const [state, setState] = useState(() => ({
    key,
    ...readDraft(key, initial),
  }));
  let current = state;
  if (state.key !== key) {
    current = { key, ...readDraft(key, initial) };
    setState(current);
  }
  const latest = useRef(current);
  latest.current = current;
  const setValue = useCallback(
    (next) => {
      const previous = latest.current;
      if (previous.key !== key) return;
      const value = typeof next === "function" ? next(previous.value) : next;
      const empty =
        JSON.stringify(value) === JSON.stringify(initialRef.current.value);
      const ok = empty ? removeDraft(key) : writeDraft(key, value);
      const changed = {
        ...previous,
        value,
        saved: !!key && !empty && ok,
        error: !!key && !ok,
      };
      latest.current = changed;
      setState(changed);
    },
    [key],
  );
  const clear = useCallback(
    (reset = false) => {
      if (latest.current.key !== key) return;
      const ok = removeDraft(key);
      const next = {
        ...latest.current,
        ...(reset ? { value: initialRef.current.value } : {}),
        saved: false,
        restored: false,
        error: !!key && !ok,
      };
      latest.current = next;
      setState(next);
    },
    [key],
  );
  return [
    current.value,
    setValue,
    {
      key,
      saved: current.saved,
      restored: current.restored,
      error: current.error,
      clear,
      discard: () => clear(true),
    },
  ];
}

export function useDraftFiles(key) {
  const [state, setState] = useState({
    key,
    files: [],
    ready: !key,
    pending: false,
    error: false,
  });
  const latest = useRef(state);
  latest.current = state;
  const version = useRef(0);
  useEffect(() => {
    let active = true;
    const revision = ++version.current;
    const fresh = { key, files: [], ready: !key, pending: false, error: false };
    latest.current = fresh;
    setState(fresh);
    if (key)
      readDraftFiles(key)
        .then((files) => {
          if (active && version.current === revision) {
            const next = { ...fresh, files, ready: true };
            latest.current = next;
            setState(next);
          }
        })
        .catch(() => {
          if (active && version.current === revision) {
            const next = { ...fresh, ready: true, error: true };
            latest.current = next;
            setState(next);
          }
        });
    return () => {
      active = false;
    };
  }, [key]);
  const setFiles = useCallback(
    (next) => {
      if (latest.current.key !== key || !latest.current.ready) return;
      const files =
        typeof next === "function" ? next(latest.current.files) : next;
      const revision = ++version.current;
      const changed = { key, files, ready: true, pending: true, error: false };
      latest.current = changed;
      setState(changed);
      writeDraftFiles(key, files)
        .then(() => {
          if (latest.current.key === key && version.current === revision) {
            const done = { ...changed, pending: false };
            latest.current = done;
            setState(done);
          }
        })
        .catch(() => {
          if (latest.current.key === key && version.current === revision) {
            const failed = { ...changed, pending: false, error: true };
            latest.current = failed;
            setState(failed);
          }
        });
    },
    [key],
  );
  const clear = useCallback(() => {
    const revision = ++version.current;
    const next = { key, files: [], ready: true, pending: false, error: false };
    latest.current = next;
    setState(next);
    return removeDraftFiles(key).catch(() => {
      if (latest.current.key === key && version.current === revision)
        setState({ ...next, error: true });
    });
  }, [key]);
  useEffect(() => {
    if (!state.pending) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.pending]);
  return [
    state.key === key ? state.files : [],
    setFiles,
    { ...state, ready: state.key === key && state.ready, clear },
  ];
}
