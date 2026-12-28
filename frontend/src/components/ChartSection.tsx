import type { JSX } from "react";
import { firstYear, type Indicator } from "../api/indicator";
import { SCALE_NOTICES } from "../notices";
import BigChart from "./BigChart";

interface Props {
  /** undefined: still loading. null: not available. The space is reserved. */
  readonly data: Indicator | null | undefined;
}

export default function ChartSection({ data }: Props): JSX.Element {
  const scaleNotice = data && SCALE_NOTICES[data.id];
  return (
    <section aria-labelledby="chart-title">
      <h2 id="chart-title" className="visually-hidden">
        Evolución
      </h2>
      <div className="chart">
        {data === null && <p>Gráfico no disponible.</p>}
        {data && <BigChart data={data} />}
      </div>
      {data && (
        <p className="chart-note">
          {data.late_start !== null && (
            <strong>Datos desde {firstYear(data)}. </strong>
          )}
          Franjas: las crisis. Círculos blancos: justo antes de cada una. Punto
          naranja: hoy.{scaleNotice && <strong> {scaleNotice}</strong>}
        </p>
      )}
    </section>
  );
}
