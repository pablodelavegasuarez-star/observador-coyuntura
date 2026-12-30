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
  readonly change: IndicatorChange;
  readonly data: Indicator;
  /** "en un año" */
  readonly term: string;
}

/** "−0,8 puntos en un mes*", with the marks of rules P3 and P4, and in blue
    whatever its direction, like in ChangeValue. */
export default function ChangeText({ change, data, term }: Props): JSX.Element {
  if (change.value === null) {
    return (
      <>
        {NO_DATA} {term}
      </>
    );
  }
  // A calculated change is as provisional as the level it comes from (P4).
  const flag = change.calculated ? data.latest.flag : change.flag;
  return (
    <>
      <strong className="change-value">
        {formatSigned(change.value, data.change_decimals)}{" "}
        {formatUnit(change.unit)}
      </strong>
      {` ${term}`}
      {change.calculated && <CalculatedMark />}
      {isProvisional(flag) && <ProvisionalMark />}
    </>
  );
}
