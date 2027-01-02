import type { CSSProperties } from "react";

/** For the class "as-long-as": unseen, this text keeps the place of another. */
export function asLongAs(text: string): CSSProperties {
  return { "--longest": JSON.stringify(text) } as CSSProperties;
}
