import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import {
  nearestMoment,
  yearBefore,
  type Moment,
  type Moments,
} from "../api/moments";
import {
  capitalise,
  currentLabel,
  formatAgainst,
  formatCompared,
  formatLevelWithUnit,
  formatPartOfYear,
  formatPeriod,
  formatShortPeriod,
} from "../format/format";
import { useIsWide } from "../useIsWide";
import { ComparisonRow, ComparisonSentence } from "./ComparisonRow";
import DistanceBar from "./DistanceBar";
import { CalculatedMark } from "./Marks";
import PieceStatus from "./PieceStatus";
import {
  choosePeriod,
  chooseRecord,
  type MomentChoice,
  type RecordKind,
} from "./momentChoice";

const TITLE = "Compara con otro momento";
const RECORDS = [
  { record: "highest", text: "El más alto" },
  { record: "lowest", text: "El más bajo" },
] as const satisfies readonly { record: RecordKind; text: string }[];

interface ChoiceProps {
  readonly choice: MomentChoice;
  readonly onChoose: (choice: MomentChoice) => void;
}

interface Props extends ChoiceProps {
  readonly data: Indicator;
  /** undefined: still loading. null: not available. */
  readonly moments: Moments | null | undefined;
  readonly onRetry: () => void;
}

/** The dates of the list and nothing else. On another year, if that month is
    not there, the nearest one that is. */
function Controls({
  moments,
  shown,
  choice,
  onChoose,
}: ChoiceProps & {
  readonly moments: Moments;
  readonly shown: Moment;
}): JSX.Element {
  const list: readonly Moment[] = moments.moments;
  const year = shown.period.slice(0, 4);
  const years = [...new Set(list.map(({ period }) => period.slice(0, 4)))];
  const choose = (period: string): void => {
    onChoose(
      choosePeriod(choice, nearestMoment(moments, period)?.period ?? period),
    );
  };
  return (
    <div className="moment-controls">
      <label>
        {moments.frequency === "M" ? "Mes" : "Trimestre"}
        <select
          value={shown.period}
          onChange={({ target }) => {
            choose(target.value);
          }}
        >
          {list
            .filter(({ period }) => period.startsWith(year))
            .map(({ period }) => (
              <option key={period} value={period}>
                {formatPartOfYear(period)}
              </option>
            ))}
        </select>
      </label>
      <label>
        Año
        <select
          value={year}
          onChange={({ target }) => {
            choose(`${target.value}${shown.period.slice(4)}`);
          }}
        >
          {years.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      {RECORDS.map(
        ({ record, text }) =>
          moments[record] !== null && (
            <button
              key={record}
              type="button"
              onClick={() => {
                onChoose(chooseRecord(choice, moments, record));
              }}
            >
              {text}
            </button>
          ),
      )}
    </div>
  );
}

/** "Hoy es el dato más alto desde 2000": today is not compared with itself. */
function todayIsRecord(moments: Moments, record: RecordKind): string {
  const list: readonly Moment[] = moments.moments;
  const year = list.find(({ value }) => value !== null)?.period.slice(0, 4);
  const word = record === "highest" ? "alt" : "baj";
  return moments.basis === "point"
    ? `Hoy es el dato más ${word}o desde ${year ?? ""}`
    : `La media de los ${currentLabel(moments).toLowerCase()} es la más ${word}a desde ${year ?? ""}`;
}

/** "3.er trimestre de 2026: 359.294 millones de euros" or, with averages, "12
    meses hasta octubre de 2026: 56.427 viviendas al mes de media*". */
function CurrentFigure({
  moments,
  period,
}: {
  readonly moments: Moments;
  readonly period: string;
}): JSX.Element {
  return (
    <>
      {capitalise(formatCompared(period, moments))}:{" "}
      {formatLevelWithUnit(moments.current.value, moments)}
      {moments.basis === "average" && <CalculatedMark />}
    </>
  );
}

function drawResult({
  data,
  moments,
  shown,
}: {
  readonly data: Indicator;
  readonly moments: Moments;
  readonly shown: Moment;
}): { readonly sentence: JSX.Element; readonly row: JSX.Element } {
  const today = currentLabel(moments);
  const result = {
    reference: shown.value,
    current: moments.current.value,
    difference: shown.difference,
    unit: moments.difference_unit,
  };
  const short = formatShortPeriod(shown.period);
  const whole = formatPeriod(shown.period);
  return {
    sentence: (
      <ComparisonSentence
        data={moments}
        basis={moments.basis}
        title={capitalise(formatCompared(whole, moments))}
        currentLabel={today}
        result={result}
        than={formatAgainst(whole, moments, true)}
      />
    ),
    row: (
      <ComparisonRow
        data={moments}
        name={capitalise(formatCompared(short, moments))}
        detail="El momento que has elegido"
        result={result}
        against={formatAgainst(short, moments, shown.difference === 0)}
      >
        <DistanceBar
          data={moments}
          basis={moments.basis}
          // The same scale as the rows of the crises.
          scale={
            moments.basis === "point"
              ? {
                  minimum: data.history_minimum,
                  maximum: data.history_maximum,
                }
              : moments
          }
          currentLabel={today}
          current={result.current}
          reference={result.reference}
        />
      </ComparisonRow>
    ),
  };
}

function Content({
  data,
  moments,
  choice,
  onChoose,
  onRetry,
}: Props): JSX.Element {
  if (!moments) {
    return <PieceStatus name={TITLE} data={moments} onRetry={onRetry} />;
  }
  const shown = nearestMoment(
    moments,
    choice.period ?? yearBefore(moments.current.period),
  );
  if (shown === undefined) {
    return <p>No hay otros momentos con los que comparar.</p>;
  }
  const record = choice.todayIs && todayIsRecord(moments, choice.todayIs);
  const { sentence, row } = drawResult({ data, moments, shown });
  const heard = record ? (
    <p className="visually-hidden">
      {record}.{" "}
      <CurrentFigure
        moments={moments}
        period={formatPeriod(moments.current.period)}
      />
      .
    </p>
  ) : (
    sentence
  );
  return (
    <>
      <Controls
        moments={moments}
        shown={shown}
        choice={choice}
        onChoose={onChoose}
      />
      {/* Said aloud only when the reader chooses, not when it loads. */}
      <div role="status">{choice.isNew && heard}</div>
      {!choice.isNew && heard}
      {record ? (
        <div aria-hidden="true">
          <p className="moment-record">{record}</p>
          <p className="moment-record-figure">
            <CurrentFigure
              moments={moments}
              period={formatShortPeriod(moments.current.period)}
            />
          </p>
        </div>
      ) : (
        row
      )}
    </>
  );
}

/** Today against the moment that the reader chooses. On a phone, folded in one
    line. Its height is the same while it loads and with any date. */
export default function MomentComparison(props: Props): JSX.Element {
  const isWide = useIsWide();
  const { choice, onChoose } = props;
  const content = (
    <div className="moment">
      <Content {...props} />
    </div>
  );
  return (
    <section className="minor" aria-labelledby="moment-title">
      {isWide ? (
        <>
          <h2 id="moment-title">{TITLE}</h2>
          {content}
        </>
      ) : (
        <details
          className="moment-fold"
          open={choice.isOpen}
          onToggle={({ currentTarget }) => {
            if (currentTarget.open !== choice.isOpen) {
              onChoose({ ...choice, isOpen: currentTarget.open });
            }
          }}
        >
          <summary>
            <h2 id="moment-title">{TITLE}</h2>
          </summary>
          {content}
        </details>
      )}
    </section>
  );
}
