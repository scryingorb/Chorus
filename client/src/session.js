import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { api } from "./api";

export const Session = createContext(null);
export const useSession = () => useContext(Session);

export function useResource(path, poll = 0) {
  const { revision } = useSession();
  const [state, setState] = useState({});
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer;
    async function load() {
      try {
        const data = await api(path, { signal });
        if (!signal.aborted) setState({ path, data });
      } catch (error) {
        if (!signal.aborted) setState({ path, error });
      }
      if (!signal.aborted && poll) timer = setTimeout(load, poll);
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [path, revision, poll, attempt]);

  return { ...(state.path === path ? state : {}), retry: () => retry(n => n + 1) };
}

export function useBack(fallback = "/") {
  const navigate = useNavigate();
  const { state } = useLocation();
  return () => state?.inside ? navigate(-1) : navigate(fallback, { replace: true });
}

// Restore only after the actual list is mounted, not the shorter loading view.
export function usePosition(ready, initial) {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const { offsets } = useSession();
  const placed = useRef();
  useLayoutEffect(() => {
    if (!ready || placed.current === key) return;
    placed.current = key;
    if (navigation === "POP" && offsets.has(key)) window.scrollTo(0, offsets.get(key));
    else {
      window.scrollTo(0, 0);
      initial?.();
    }
    return () => {
      offsets.set(key, window.scrollY);
      if (offsets.size > 80) offsets.delete(offsets.keys().next().value);
      placed.current = null;
    };
  }, [key, ready, navigation, offsets]);
}

export function useMutation() {
  const { notify } = useSession();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  async function run(callback) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try { await callback(); }
    catch (error) { notify(error.message || "Please try again."); }
    finally { pending.current = false; setBusy(false); }
  }
  return [busy, run];
}

export function timeAgo(value) {
  const seconds = (Date.now() - Date.parse(value)) / 1000;
  if (seconds < 60) return "now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h";
  return Math.floor(seconds / 86400) + "d";
}

export const inside = { inside: true };
export const profileUrl = user => "/profile/" + encodeURIComponent(user.username);
export const threadUrl = post => "/posts/" + encodeURIComponent(post.id);
export const chatUrl = user => "/messages/" + encodeURIComponent(user.id);
