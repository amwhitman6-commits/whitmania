"use client";

import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/**
 * Reads a browser-only value (window.location, localStorage, a random name)
 * without a hydration mismatch and without setting state from an effect.
 *
 * React renders `serverFallback` during SSR and hydration, then swaps in
 * `read()` immediately afterwards — which is precisely what
 * useSyncExternalStore exists to do.
 *
 * `read` must return a stable value: the same string or number every call, or
 * React will re-render forever. Cache anything randomly generated at module
 * scope before returning it.
 */
export function useClientValue<T>(read: () => T, serverFallback: T): T {
  return useSyncExternalStore(neverChanges, read, () => serverFallback);
}
