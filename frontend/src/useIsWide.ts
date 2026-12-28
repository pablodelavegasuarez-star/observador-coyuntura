import { useSyncExternalStore } from "react";

// The same width as in the style sheets: from here on it is not a phone.
const WIDE = "(min-width: 40rem)";

function subscribe(notify: () => void): () => void {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => {
    query.removeEventListener("change", notify);
  };
}

/** Whether the screen is wider than a phone, for what is folded only there. */
export function useIsWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches);
}
