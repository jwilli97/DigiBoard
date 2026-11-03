import { useSyncExternalStore } from "react";

/** No-op store subscription: the value never changes after hydration. */
const emptySubscribe = () => () => {};

/**
 * False during the server render and hydration pass, true from the client
 * render that follows. That render is the same pass in which useLocalStorage
 * swaps in stored values, so gating on this avoids flashing (and re-rolling
 * from) the server-rendered defaults.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}
