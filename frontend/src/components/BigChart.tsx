import { Suspense, lazy, type JSX } from "react";
import type { Indicator } from "../api/indicator";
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
  readonly data: Indicator;
}

/** The chart of the history. It fills the element that contains it. */
export default function BigChart({ data }: Props): JSX.Element {
  return (
    <ErrorBoundary fallback={<ChartUnavailable />}>
      <Suspense fallback={<p>Cargando el gráfico…</p>}>
        <HistoryChart data={data} />
      </Suspense>
    </ErrorBoundary>
  );
}
