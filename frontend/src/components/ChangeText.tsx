import type { JSX } from "react";
import type { Indicator, IndicatorChange } from "../api/indicator";
import {
  NO_DATA,
  formatChange,
  formatTerm,
  isProvisional,
} from "../format/format";
import ChangeValue from "./ChangeValue";
import { CalculatedMark, ProvisionalMark } from "./Marks";

interface Props {
  readonly change: IndicatorChange;
  readonly data: Indicator;
  /** "un año" */
  readonly span: string;
}

/** "−0,8 puntos en un mes*" or "Igual* que hace un mes", with the marks of rules
    P3 and P4. */
export default function ChangeText({ change, data, span }: Props): JSX.Element {
  const term = formatTerm(change.value, span);
  if (change.value === null) {
    return (
      <>
        {NO_DATA} {term}
      </>
    );
  }
  if (change.value === 0) {
    return (
      <>
        <ChangeValue change={change} data={data} /> {term}
      </>
    );
  }
  // A calculated change is as provisional as the level it comes from (P4).
  const flag = change.calculated ? data.latest.flag : change.flag;
  return (
    <>
      <strong className="change-value">
        {formatChange(change.value, change.unit, data.change_decimals)}
      </strong>
      {` ${term}`}
      {change.calculated && <CalculatedMark />}
      {isProvisional(flag) && <ProvisionalMark />}
    </>
  );
}
