import type { JSX } from "react";
import {
  firstYear,
  shortChange,
  type Indicator,
  type IndicatorChange,
} from "../api/indicator";
import {
  NO_DATA,
  PERIOD_WORDS,
  capitalise,
  formatLevel,
  formatNumber,
  formatPeriod,
  formatSigned,
  formatUnit,
  isProvisional,
  splitUnit,
} from "../format/format";
import { CalculatedMark, ProvisionalMark } from "./Marks";

interface ChangeProps {
  readonly label: string;
  readonly change: IndicatorChange;
  readonly data: Indicator;
}

function Change({ label, change, data }: ChangeProps): JSX.Element {
  // A calculated change is as provisional as the level it comes from (P4).
  const flag = change.calculated ? data.latest.flag : change.flag;
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {change.value === null ? (
          NO_DATA
        ) : (
          <>
            {formatSigned(change.value, data.change_decimals)}{" "}
            {formatUnit(change.unit)}
            {change.calculated && <CalculatedMark />}
            {isProvisional(flag) && <ProvisionalMark />}
          </>
        )}
      </dd>
    </div>
  );
}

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
      <p className="latest">
        <strong>{formatLevel(latest.value, data)}</strong>
        {latest.value !== null && isProvisional(latest.flag) && (
          <ProvisionalMark />
        )}
      </p>
      <p className="unit">
        {rest !== "" && (
          <>
            {capitalise(rest)}
            <br />
          </>
        )}
        {capitalise(formatPeriod(latest.period))}
      </p>
      <dl className="changes">
        {short !== null && (
          <Change
            label={`Frente al ${one} anterior`}
            change={short}
            data={data}
          />
        )}
        {yearly !== null && (
          <Change
            label={`Frente al mismo ${one} del año anterior`}
            change={yearly}
            data={data}
          />
        )}
      </dl>
      <p>
        {percentile === null
          ? `Posición en su historia: ${NO_DATA}.`
          : `Ha sido más bajo en el ${formatNumber(percentile, 1)} % de los ${many} desde ${firstYear(data)}.`}
      </p>
    </>
  );
}
