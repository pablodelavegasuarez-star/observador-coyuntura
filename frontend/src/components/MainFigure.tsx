import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import {
  NO_DATA,
  formatNumber,
  formatSigned,
  formatUnit,
  isProvisional,
  splitUnit,
} from "../format/format";
import type { IndicatorPage } from "../pages";
import { CalculatedMark, ProvisionalMark } from "./Marks";

interface Props {
  readonly page: IndicatorPage;
  readonly data: Indicator;
}

/** The big figure of an indicator, its small unit and what it is. */
export default function MainFigure({ page, data }: Props): JSX.Element {
  const { latest, yearly_change: yearly } = data;
  const isLevel = page.figure === "level";
  const value = isLevel ? latest.value : (yearly?.value ?? null);
  const level = splitUnit(data.unit);
  const symbol = isLevel ? level.symbol : yearly && formatUnit(yearly.unit);
  const rest = isLevel ? level.rest : "en un año";
  const isCalculated = !isLevel && yearly?.calculated === true;
  const flag = isLevel || isCalculated ? latest.flag : (yearly?.flag ?? null);
  return (
    <p className="main-figure">
      {value === null ? (
        <strong className="no-data">{NO_DATA}</strong>
      ) : (
        <strong>
          {isLevel
            ? formatNumber(value, data.level_decimals)
            : formatSigned(value, data.change_decimals)}
        </strong>
      )}
      {value !== null && symbol && (
        <span className="unit unit-symbol"> {symbol}</span>
      )}
      {value !== null && isCalculated && <CalculatedMark />}
      {value !== null && isProvisional(flag) && <ProvisionalMark />}
      {rest !== "" && (
        <span className={isLevel ? "unit unit-rest" : "unit unit-term"}>
          {" "}
          {rest}
        </span>
      )}
    </p>
  );
}
