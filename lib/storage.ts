import { useSyncExternalStore } from "react";

/**
 * A value kept in localStorage and shared by every component and tab.
 * `parse` checks whatever was stored, since it may be old or hand-edited.
 */
export function createPersistentStore<T>(
  key: string,
  fallback: T,
  parse: (raw: unknown) => T,
) {
  let value = fallback;
  let loaded = false;
  const listeners = new Set<() => void>();

  function read(): T {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : parse(JSON.parse(raw));
    } catch {
      return fallback;
    }
  }

  function get(): T {
    if (!loaded) {
      value = read();
      loaded = true;
    }
    return value;
  }

  function onStorage(e: StorageEvent) {
    // A null key means another tab cleared all of localStorage.
    if (e.key !== key && e.key !== null) return;
    value = read();
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  }

  function set(update: (prev: T) => T) {
    value = update(get());
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is full or blocked: keep the value for this visit.
    }
    listeners.forEach((l) => l());
  }

  return {
    set,
    // Hydrates with the fallback, then re-renders with the stored value.
    use: () => useSyncExternalStore(subscribe, get, () => fallback),
  };
}
