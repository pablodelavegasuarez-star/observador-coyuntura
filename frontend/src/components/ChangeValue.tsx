import type { JSX } from "react";
import type { Indicator, IndicatorChange } from "../api/indicator";
import {
  NO_DATA,
  formatSigned,
  formatUnit,
  isProvisional,
} from "../format/format";
import { CalculatedMark, ProvisionalMark } from "./Marks";

interface Props {
  /** null: the answer does not have the change that was asked for. */
  readonly change: IndicatorChange | null;
  readonly data: Indicator;
}

/** "−0,8 puntos*", with its sign (rule P15) and in blue whatever its direction:
    the site compares, it does not judge. */
export default function ChangeValue({ change, data }: Props): JSX.Element {
  if (change === null || change.value === null) {
    return <strong className="change-value">{NO_DATA}</strong>;
  }
  // A calculated change is as provisional as the level it comes from (P4).
  const flag = change.calculated ? data.latest.flag : change.flag;
  return (
    <>
      <strong className="change-value">
        {formatSigned(change.value, data.change_decimals)}{" "}
        {formatUnit(change.unit)}
        {change.calculated && <CalculatedMark />}
      </strong>
      {isProvisional(flag) && <ProvisionalMark />}
    </>
  );
}
