import type { JSX } from "react";
import type { Indicator, IndicatorChange } from "../api/indicator";
import ChangeValue from "./ChangeValue";

interface Props {
  /** "Frente al mes anterior" */
  readonly term: string;
  readonly change: IndicatorChange | null;
  readonly data: Indicator;
}

/** A change on the coloured header: its term, small, and its figure. */
export default function ChangeBox({ term, change, data }: Props): JSX.Element {
  return (
    <div className="change-box">
      <p>{term}</p>
      <p className="change-box-value">
        <ChangeValue change={change} data={data} />
      </p>
    </div>
  );
}
