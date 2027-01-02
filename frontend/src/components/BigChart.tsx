import { Suspense, lazy, type JSX } from "react";
import type { Indicator } from "../api/indicator";
import ChartUnavailable from "./ChartUnavailable";
import ErrorBoundary from "./ErrorBoundary";

// Recharts weighs more than the rest of the site, so it travels in its own
// file and the latest value does not wait for it.
const HistoryChart = lazy(() => import("./HistoryChart"));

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
