import { Suspense, lazy, type JSX } from "react";
import type { UnemploymentRate } from "../api/unemploymentRate";
import ErrorBoundary from "./ErrorBoundary";

// Recharts weighs more than the rest of the site, so it travels in its own
// file and the latest value does not wait for it.
const UnemploymentChart = lazy(() => import("./UnemploymentChart"));

interface Props {
  readonly data: UnemploymentRate;
}

export default function ChartSection({ data }: Props): JSX.Element {
  return (
    <section aria-labelledby="chart-title">
      <h2 id="chart-title">Evolución desde 2000</h2>
      <p>{data.unit}. Las franjas señalan las crisis.</p>
      <div className="chart">
        <ErrorBoundary fallback={<p role="status">Gráfico no disponible.</p>}>
          <Suspense fallback={<p role="status">Cargando el gráfico…</p>}>
            <UnemploymentChart series={data.series} episodes={data.episodes} />
          </Suspense>
        </ErrorBoundary>
      </div>
    </section>
  );
}
