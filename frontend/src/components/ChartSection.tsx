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
      <h2 id="chart-title">Evolución</h2>
      <div className="chart">
        {data === null && <p>Gráfico no disponible.</p>}
        {data && <BigChart data={data} />}
      </div>
      {data && (
        <p className="chart-note">
          {data.unit}.{" "}
          {data.late_start !== null && (
            <strong>Datos desde {firstYear(data)}. </strong>
          )}
          Las franjas señalan las crisis, y los círculos, el dato de justo antes
          de cada una.{scaleNotice && <strong> {scaleNotice}</strong>}
        </p>
      )}
    </section>
  );
}
