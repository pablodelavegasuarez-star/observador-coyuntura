import type { JSX } from "react";
import type {
  CalculatedChange,
  UnemploymentRate,
} from "../api/unemploymentRate";
import {
  NO_DATA,
  describeFlag,
  formatChange,
  formatMonth,
  formatNumber,
} from "../format/format";

interface ChangeProps {
  readonly label: string;
  readonly change: CalculatedChange;
}

function Change({ label, change }: ChangeProps): JSX.Element {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {change.value === null
          ? NO_DATA
          : `${formatChange(change.value)} ${change.unit}`}
        *
      </dd>
    </div>
  );
}

interface Props {
  readonly data: UnemploymentRate;
}

export default function UnemploymentSummary({ data }: Props): JSX.Element {
  const { latest, percentile } = data;
  return (
    <section className="summary" aria-labelledby="indicator-name">
      <div>
        <h2 id="indicator-name">{data.name}</h2>
        <p className="latest">
          {latest.value === null ? (
            <strong>{NO_DATA}</strong>
          ) : (
            <>
              <strong>{formatNumber(latest.value)}</strong> {data.unit}
            </>
          )}
        </p>
        <p>
          Último mes: {formatMonth(latest.period)}
          {latest.flag !== null && ` · ${describeFlag(latest.flag)}`}
        </p>
      </div>
      <div>
        <dl className="changes">
          <Change label="Frente al mes anterior" change={data.monthly_change} />
          <Change
            label="Frente al mismo mes del año anterior"
            change={data.yearly_change}
          />
        </dl>
        <p>
          {percentile === null
            ? "Comparación con los demás meses desde 2000: sin dato."
            : `Más alto que en el ${formatNumber(percentile)} % de los demás meses desde 2000.`}
        </p>
      </div>
    </section>
  );
}
