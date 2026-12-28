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
  /** "en un año"; nothing if the term is already said next to it. */
  readonly term?: string;
}

/** "−0,8 puntos en un mes*", with the marks of rules P3 and P4. */
export default function ChangeText({ change, data, term }: Props): JSX.Element {
  if (change.value === null) {
    return (
      <>
        {NO_DATA}
        {term && ` ${term}`}
      </>
    );
  }
  // A calculated change is as provisional as the level it comes from (P4).
  const flag = change.calculated ? data.latest.flag : change.flag;
  return (
    <>
      <strong>
        {formatSigned(change.value, data.change_decimals)}{" "}
        {formatUnit(change.unit)}
      </strong>
      {term && ` ${term}`}
      {change.calculated && <CalculatedMark />}
      {isProvisional(flag) && <ProvisionalMark />}
    </>
  );
}
