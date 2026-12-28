import type { JSX } from "react";
import type { Indicator, IndicatorChange } from "../api/indicator";
import {
  NO_DATA,
  formatSigned,
  formatUnit,
  isProvisional,
} from "../format/format";
import { CalculatedMark, ProvisionalMark } from "./Marks";

const SHAPES = {
  up: "M7 1.5 L13 12 L1 12 Z",
  down: "M7 12.5 L13 2 L1 2 Z",
  equal: "M1 3 H13 V5.6 H1 Z M1 8.4 H13 V11 H1 Z",
} as const;

/** ▲, ▼ or =, as the value that is shown says. A screen reader skips it,
    because it already hears the sign. */
function ChangeSymbol({ value }: { readonly value: number }): JSX.Element {
  const shape = value > 0 ? "up" : value < 0 ? "down" : "equal";
  return (
    <svg
      className="change-symbol"
      data-shape={shape}
      viewBox="0 0 14 14"
      aria-hidden="true"
    >
      <path d={SHAPES[shape]} />
    </svg>
  );
}

interface Props {
  /** null: the answer does not have the change that was asked for. */
  readonly change: IndicatorChange | null;
  readonly data: Indicator;
}

/** "▼ −0,8 puntos*", in blue whatever its direction: the site compares, it does
    not judge. */
export default function ChangeValue({ change, data }: Props): JSX.Element {
  if (change === null || change.value === null) {
    return <strong className="change-value">{NO_DATA}</strong>;
  }
  // A calculated change is as provisional as the level it comes from (P4).
  const flag = change.calculated ? data.latest.flag : change.flag;
  return (
    <>
      <ChangeSymbol value={change.value} />
      <strong className="change-value">
        {formatSigned(change.value, data.change_decimals)}{" "}
        {formatUnit(change.unit)}
        {change.calculated && <CalculatedMark />}
      </strong>
      {isProvisional(flag) && <ProvisionalMark />}
    </>
  );
}
