import { Suspense, lazy, type JSX } from "react";
import { firstYear, type Indicator } from "../api/indicator";
import { SCALE_NOTICES } from "../notices";
import { reloadPage } from "../reloadPage";
import ErrorBoundary from "./ErrorBoundary";

// Recharts weighs more than the rest of the site, so it travels in its own
// file and the latest value does not wait for it.
const HistoryChart = lazy(() => import("./HistoryChart"));

// After a new version is published, a page that was open asks for a file that
// no longer exists. Only loading the page again gets the new names.
function ChartUnavailable(): JSX.Element {
  return (
    <div role="status">
      <p>
        <strong>No se ha podido mostrar el gráfico.</strong> Puede que haya una
        versión nueva de la web. Los datos de esta página siguen siendo válidos.
      </p>
      <button type="button" onClick={reloadPage}>
        Recargar la página
      </button>
    </div>
  );
}

interface Props {
  /** undefined: still loading. null: not available. The space is reserved. */
  readonly data: Indicator | null | undefined;
}

export default function ChartSection({ data }: Props): JSX.Element {
  const loading = <p>Cargando el gráfico…</p>;
  const scaleNotice = data && SCALE_NOTICES[data.id];
  return (
    <section aria-labelledby="chart-title">
      <h2 id="chart-title">Evolución</h2>
      <div className="chart">
        {data === null && <p>Gráfico no disponible.</p>}
        {data && (
          <ErrorBoundary fallback={<ChartUnavailable />}>
            <Suspense fallback={loading}>
              <HistoryChart data={data} />
            </Suspense>
          </ErrorBoundary>
        )}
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
