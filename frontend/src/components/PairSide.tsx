import { Suspense, lazy, type JSX } from "react";
import { Link } from "wouter";
import { lateStartYear, type MainSeries } from "../api/mainSeries";
import { NO_DATA, capitalise } from "../format/format";
import {
  formatMainPeriod,
  formatMainValue,
  isLatestProvisional,
  unsaidUnit,
} from "../format/mainSeries";
import { pagePath, type IndicatorPage } from "../pages";
import ChartUnavailable from "./ChartUnavailable";
import ErrorBoundary from "./ErrorBoundary";
import Loading from "./Loading";
import { CalculatedMark, ProvisionalMark } from "./Marks";
import PieceStatus from "./PieceStatus";

// With Recharts, in its own file, as in the page of an indicator.
const PairChart = lazy(() => import("./PairChart"));

function Figure({ data }: { readonly data: MainSeries }): JSX.Element {
  const { value } = data.latest;
  const unit = unsaidUnit(data);
  return (
    <p className="face-figure">
      <strong className={value === null ? "no-data" : undefined}>
        {value === null ? capitalise(NO_DATA) : formatMainValue(value, data)}
      </strong>
      {value !== null && data.calculated && <CalculatedMark />}
      {isLatestProvisional(data) && <ProvisionalMark />}
      {value !== null && unit !== "" && (
        <span className="face-unit"> {unit}</span>
      )}
    </p>
  );
}

interface Props {
  readonly page: IndicatorPage;
  /** undefined: still loading. null: not available. */
  readonly data: MainSeries | null | undefined;
  /** The last month of the axis; null while the chart has to wait for the other
      one. */
  readonly axisEnd: number | null;
  /** Only one of the two says aloud that it is loading. */
  readonly saysLoading: boolean;
  readonly onRetry: () => void;
}

/** The latest value of an indicator and, under it, its history. Its height does
    not depend on what has arrived. */
export default function PairSide({
  page,
  data,
  axisEnd,
  saysLoading,
  onRetry,
}: Props): JSX.Element {
  const since = data ? lateStartYear(data) : null;
  return (
    <article className="face-side" aria-labelledby={`face-${page.id}`}>
      <h2 id={`face-${page.id}`}>
        <Link href={pagePath(page)}>{page.name}</Link>
      </h2>
      <div className="face-latest">
        {data && (
          <>
            <Figure data={data} />
            <p className="face-period">
              {capitalise(formatMainPeriod(data.latest.period, data))},{" "}
              {data.source_name}
            </p>
            <p className="face-measure">
              {data.measure_text}
              {since !== null && (
                <>
                  . <strong>Datos desde {since}</strong>
                </>
              )}
            </p>
          </>
        )}
      </div>
      <div className="face-chart">
        {data === undefined && saysLoading && <Loading />}
        {(data === null || (data === undefined && !saysLoading)) && (
          <PieceStatus name={page.name} data={data} onRetry={onRetry} />
        )}
        {data && axisEnd === null && <p>Cargando el gráfico…</p>}
        {data && axisEnd !== null && (
          <ErrorBoundary key={data.id} fallback={<ChartUnavailable />}>
            <Suspense fallback={<p>Cargando el gráfico…</p>}>
              <PairChart data={data} end={axisEnd} />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>
    </article>
  );
}
