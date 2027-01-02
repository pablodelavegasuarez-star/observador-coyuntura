import { useSyncExternalStore } from "react";

/** "late": the names are shown in the system font, with room for ours. */
export type NameFont = "waiting" | "arrived" | "late";

/** What the names of the map wait for before they are placed. */
export const FONT_WAIT_MS = 3_000;

// Kept here: on the next visit to the page the font is already known. Once
// decided it does not change, so a font that arrives later moves nothing.
let state: NameFont = "waiting";
let isAsked = false;
const listeners = new Set<() => void>();

function decide(result: NameFont): void {
  if (state === "waiting") {
    state = result;
    for (const listener of listeners) {
      listener();
    }
  }
}

async function askForFont(): Promise<void> {
  const limit = setTimeout(() => {
    decide("late");
  }, FONT_WAIT_MS);
  try {
    // An empty list means that no font was found.
    const faces = await document.fonts?.load(
      '600 1em "Libre Franklin Variable"',
      "Aó",
    );
    decide(faces?.length ? "arrived" : "late");
  } catch {
    decide("late");
  }
  clearTimeout(limit);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!isAsked) {
    isAsked = true;
    void askForFont();
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Whether the names of the indicators can already be measured. */
export function useNameFont(): NameFont {
  return useSyncExternalStore(subscribe, () => state);
}
