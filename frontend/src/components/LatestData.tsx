import type { JSX } from "react";
import { firstYear, shortChange, type Indicator } from "../api/indicator";
import {
  NO_DATA,
  PERIOD_WORDS,
  capitalise,
  formatLevel,
  formatNumber,
  formatPeriod,
  isProvisional,
  splitUnit,
} from "../format/format";
import ChangeBox from "./ChangeBox";
import { ProvisionalMark } from "./Marks";

interface Props {
  readonly data: Indicator;
}

export default function LatestData({ data }: Props): JSX.Element {
  const { latest, percentile, yearly_change: yearly } = data;
  const short = shortChange(data);
  const { one, many } = PERIOD_WORDS[data.frequency];
  const { rest } = splitUnit(data.unit);
  return (
    <>
      <p className="latest-period">
        <span className="today-dot" aria-hidden="true" />
        {capitalise(formatPeriod(latest.period))}
      </p>
      <p className="latest">
        <strong className={latest.value === null ? "no-data" : undefined}>
          {formatLevel(latest.value, data)}
        </strong>
        {latest.value !== null && isProvisional(latest.flag) && (
          <ProvisionalMark />
        )}
      </p>
      {rest !== "" && <p className="latest-unit">{rest}</p>}
      <div className="changes">
        {short !== null && (
          <ChangeBox
            term={`Frente al ${one} anterior`}
            change={short}
            data={data}
          />
        )}
        {yearly !== null && (
          <ChangeBox term="Frente a hace un año" change={yearly} data={data} />
        )}
      </div>
      <p className="latest-place">
        {percentile === null ? (
          `Posición en su historia: ${NO_DATA}.`
        ) : (
          <>
            Ha sido más bajo en el{" "}
            <strong className="unbroken">
              {formatNumber(percentile, 1)} %
            </strong>{" "}
            de los {many} desde {firstYear(data)}.
          </>
        )}
      </p>
    </>
  );
}
