import { useSyncExternalStore } from "react";

// The same width as in the style sheets: from here on it is not a phone.
const WIDE = "(min-width: 40rem)";

// Here the map of "Dónde estamos" fits with all its names.
const MAP = "(min-width: 56rem)";

const subscribeTo =
  (media: string) =>
  (notify: () => void): (() => void) => {
    const query = window.matchMedia(media);
    query.addEventListener("change", notify);
    return () => {
      query.removeEventListener("change", notify);
    };
  };
const subscribe = subscribeTo(WIDE);
const subscribeMap = subscribeTo(MAP);

/** Whether the screen is wider than a phone, for what is folded only there. */
export function useIsWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches);
}

/** Whether the map of "Dónde estamos" fits; if not, its list is shown. */
export function useHasMap(): boolean {
  return useSyncExternalStore(
    subscribeMap,
    () => window.matchMedia(MAP).matches,
  );
}
