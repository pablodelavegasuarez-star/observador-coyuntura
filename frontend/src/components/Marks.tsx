import type { JSX } from "react";

/** "*": calculated by us. It is also read aloud (rules P3 and P6). */
export function CalculatedMark(): JSX.Element {
  return (
    <>
      <span aria-hidden="true">*</span>
      <span className="visually-hidden"> (calculado por nosotros)</span>
    </>
  );
}

/** "(p)": provisional according to the source (rules P4 and P6). */
export function ProvisionalMark(): JSX.Element {
  return (
    <>
      {" "}
      <span className="provisional" aria-hidden="true">
        (p)
      </span>
      <span className="visually-hidden">(dato provisional)</span>
    </>
  );
}
