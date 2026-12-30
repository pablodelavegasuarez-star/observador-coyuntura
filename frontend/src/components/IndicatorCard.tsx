import type { JSX } from "react";
import { Link } from "wouter";
import { firstYear, type Indicator, type IndicatorId } from "../api/indicator";
import { capitalise, formatPeriod } from "../format/format";
import { pagePath, type IndicatorPage } from "../pages";
import ChangeText from "./ChangeText";
import MainFigure from "./MainFigure";
import PieceStatus from "./PieceStatus";
import SmallChart from "./SmallChart";
import { secondChange } from "./secondChange";

export interface PieceProps {
  readonly page: IndicatorPage;
  /** undefined: still loading. null: not available. */
  readonly data: Indicator | null | undefined;
  readonly onRetry: () => void;
}

/** "Octubre de 2026, Eurostat" (rule P2), and if the history starts late, since
    when (rule P14). */
export function PeriodAndSource({
  data,
}: {
  readonly data: Indicator;
}): JSX.Element {
  return (
    <p className="period">
      {capitalise(formatPeriod(data.latest.period))}, {data.source.name}
      {data.late_start !== null && `. Datos desde ${firstYear(data)}`}
    </p>
  );
}

interface CardProps extends PieceProps {
  /** "Qué mide", which a phone never shows. */
  readonly withMeasures: boolean;
}

function IndicatorCard({
  page,
  data,
  onRetry,
  withMeasures,
}: CardProps): JSX.Element {
  const second = data && secondChange(page, data);
  const hasUnitLine = page.figure === "level" && page.unitLines > 0;
  return (
    <li className={hasUnitLine ? "card card-with-unit" : "card"}>
      <h3>
        <Link href={pagePath(page)}>{page.name}</Link>
      </h3>
      {withMeasures && (
        <p className="measures explanation">{data?.what_it_measures}</p>
      )}
      {data ? (
        <div className="card-data">
          <div>
            <MainFigure page={page} data={data} />
            {second && (
              <p className="card-change">
                <ChangeText {...second} data={data} />
              </p>
            )}
          </div>
          <PeriodAndSource data={data} />
          <SmallChart data={data} />
        </div>
      ) : (
        <PieceStatus name={page.name} data={data} onRetry={onRetry} />
      )}
    </li>
  );
}

interface CardsProps {
  /** The block: a screen reader hears it with the list. */
  readonly name: string;
  readonly pages: readonly IndicatorPage[];
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  readonly onRetry: (id: IndicatorId) => void;
  readonly withMeasures?: boolean;
}

/** The cards of a block, the same on the front page and on the page with all of
    them. With only a few, the place on the right stays empty. */
export default function IndicatorCards({
  name,
  pages,
  answers,
  onRetry,
  withMeasures = false,
}: CardsProps): JSX.Element {
  return (
    <ul className="cards" aria-label={name}>
      {pages.map((page) => (
        <IndicatorCard
          key={page.id}
          page={page}
          data={answers[page.id]}
          onRetry={() => {
            onRetry(page.id);
          }}
          withMeasures={withMeasures}
        />
      ))}
    </ul>
  );
}
