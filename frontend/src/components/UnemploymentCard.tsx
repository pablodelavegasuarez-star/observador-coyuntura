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

export default function UnemploymentCard({ data }: Props): JSX.Element {
  const { latest, percentile } = data;
  return (
    <section className="card" aria-labelledby="indicator-name">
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
      <p className="note">
        * Variación calculada por nosotros: {data.source.name} no la publica. Se
        mide en puntos porcentuales (p. p.): pasar del 10 % al 11 % es subir 1
        p. p.
      </p>
      <p className="note">
        {data.adjustment}: sin los altibajos que se repiten cada año, como los
        del verano o la Navidad, para poder comparar un mes con otro.
      </p>
    </section>
  );
}
