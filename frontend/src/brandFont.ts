import { useSyncExternalStore } from "react";

// Kept here and not in the component: each page draws the brand again, and once
// the font has arrived the dot must be there from the first draw.
let arrived = false;
const listeners = new Set<() => void>();

/** Without the font (not found, failed, or a browser that cannot tell), the
    name simply stays without its dot. */
async function askForFont(): Promise<void> {
  try {
    // An empty list means that no font was found.
    const faces = await document.fonts?.load("1em Gloock", "O");
    if (!faces?.length) {
      return;
    }
  } catch {
    return;
  }
  arrived = true;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!arrived) {
    void askForFont();
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Whether Gloock, the font of the name of the site, can already be seen. */
export function useBrandFont(): boolean {
  return useSyncExternalStore(subscribe, () => arrived);
}
