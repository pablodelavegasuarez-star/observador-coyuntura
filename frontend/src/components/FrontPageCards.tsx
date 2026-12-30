import type { JSX } from "react";
import { Link } from "wouter";
import { changeOf } from "../api/frontPage";
import {
  firstYear,
  shortChange,
  type FrontPage,
  type Indicator,
  type IndicatorChange,
  type IndicatorId,
} from "../api/indicator";
import {
  PERIOD_WORDS,
  capitalise,
  formatPeriod,
  keepTogether,
} from "../format/format";
import {
  INDICATOR_PAGES,
  pageOf,
  pagePath,
  type IndicatorPage,
} from "../pages";
import ChangeText from "./ChangeText";
import ChangeValue from "./ChangeValue";
import MainFigure from "./MainFigure";
import PieceStatus from "./PieceStatus";
import SmallChart from "./SmallChart";

interface PieceProps {
  readonly page: IndicatorPage;
  /** undefined: still loading. null: not available. */
  readonly data: Indicator | null | undefined;
  readonly onRetry: () => void;
}

/** "Octubre de 2026, Eurostat" (rule P2), and if the history starts late, since
    when (rule P14). */
function PeriodAndSource({ data }: { readonly data: Indicator }): JSX.Element {
  return (
    <p className="period">
      {capitalise(formatPeriod(data.latest.period))}, {data.source.name}
      {data.late_start !== null && `. Datos desde ${firstYear(data)}`}
    </p>
  );
}

/** With the level goes the yearly change, or the short one if it has no other;
    with the yearly change, the short one (section 4.5). */
function secondChange(
  page: IndicatorPage,
  data: Indicator,
): { readonly change: IndicatorChange; readonly term: string } | null {
  const yearly = page.figure === "level" ? data.yearly_change : null;
  const change = yearly ?? shortChange(data);
  return (
    change && {
      change,
      term: yearly ? "en un año" : `en un ${PERIOD_WORDS[data.frequency].one}`,
    }
  );
}

export function FixedFigure({ page, data, onRetry }: PieceProps): JSX.Element {
  const second = data && secondChange(page, data);
  return (
    <li>
      <div>
        <h3>
          <Link href={pagePath(page)}>{page.name}</Link>
        </h3>
        {data ? (
          <>
            <MainFigure page={page} data={data} />
            {second && (
              <p className="fixed-change">
                <ChangeValue change={second.change} data={data} /> {second.term}
              </p>
            )}
            <PeriodAndSource data={data} />
          </>
        ) : (
          <PieceStatus name={page.name} data={data} onRetry={onRetry} />
        )}
      </div>
      {data && <SmallChart data={data} />}
    </li>
  );
}

interface UnusualProps {
  readonly item: FrontPage["unusual"][number];
  readonly data: Indicator | null | undefined;
  readonly onRetry: () => void;
}

export function UnusualIndicator({
  item,
  data,
  onRetry,
}: UnusualProps): JSX.Element | null {
  const page = pageOf(item.id);
  if (page === undefined) {
    return null;
  }
  const change = data && changeOf(data, item.change);
  return (
    <li>
      <h3>
        <Link href={pagePath(page)}>{page.name}</Link>
      </h3>
      {data ? (
        <p className="unusual-change">
          {change && (
            <ChangeText
              change={change}
              data={data}
              term={
                item.change === "yearly_change"
                  ? "en un año"
                  : `en un ${PERIOD_WORDS[data.frequency].one}`
              }
            />
          )}
        </p>
      ) : (
        <PieceStatus name={page.name} data={data} onRetry={onRetry} />
      )}
      <p className="explanation">{keepTogether(item.phrase)}</p>
      {data && <PeriodAndSource data={data} />}
    </li>
  );
}

function Card({ page, data, onRetry }: PieceProps): JSX.Element {
  const second = data && secondChange(page, data);
  return (
    <li className="card">
      <h4>
        <Link href={pagePath(page)}>{page.name}</Link>
      </h4>
      <p className="measures explanation">{data?.what_it_measures}</p>
      {data ? (
        <>
          <div className="card-data">
            <div>
              <MainFigure page={page} data={data} />
              {second && (
                <p className="card-change">
                  <ChangeText {...second} data={data} />
                </p>
              )}
            </div>
            <SmallChart data={data} />
          </div>
          <PeriodAndSource data={data} />
        </>
      ) : (
        <PieceStatus name={page.name} data={data} onRetry={onRetry} />
      )}
    </li>
  );
}

const BLOCKS = [...new Set(INDICATOR_PAGES.map(({ block }) => block))];

export function IndicatorCards({
  answers,
  onRetry,
}: {
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  readonly onRetry: (id: IndicatorId) => void;
}): JSX.Element {
  return (
    <section aria-labelledby="indicators-title">
      <h2 id="indicators-title">Los 15 indicadores</h2>
      {BLOCKS.map((block) => (
        <div className="card-block" key={block}>
          <h3>{block}</h3>
          <ul className="columns-2">
            {INDICATOR_PAGES.filter((page) => page.block === block).map(
              (page) => (
                <Card
                  key={page.id}
                  page={page}
                  data={answers[page.id]}
                  onRetry={() => {
                    onRetry(page.id);
                  }}
                />
              ),
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}
