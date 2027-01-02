import { useRef, type JSX } from "react";
import { Link } from "wouter";
import type {
  FrontPage,
  Indicator,
  IndicatorChange,
  IndicatorId,
} from "../api/indicator";
import {
  NO_DATA,
  capitalise,
  formatChange,
  formatLevel,
  formatPeriod,
  formatSigned,
  formatTerm,
  formatUnit,
  isProvisional,
  keepTogether,
  splitUnit,
} from "../format/format";
import { pageOf, pagePath, type IndicatorPage } from "../pages";
import { CalculatedMark, ProvisionalMark } from "./Marks";
import PieceStatus from "./PieceStatus";

type Question = FrontPage["questions"][number];

const COUNTS = ["una", "dos", "tres", "cuatro", "cinco", "seis"] as const;

/** The only one whose unit is written: without "del PIB", its "%" would not say
    of what (section 4.7). */
const WITH_UNIT: IndicatorId = "household-debt";

/** Counted, so that one question less does not leave it wrong. Until they arrive
    it says six, the usual; if they fail, no number. */
function titleOf(frontPage: FrontPage | null | undefined): string {
  if (frontPage === null) {
    return "La economía, en preguntas";
  }
  const count = frontPage?.questions.length ?? COUNTS.length;
  return `La economía, en ${COUNTS[count - 1] ?? ""} ${count === 1 ? "pregunta" : "preguntas"}`;
}

/** The marks of a change (rules P3 and P4): a calculated one is as provisional
    as the level it comes from. */
function ChangeMarks({
  change,
  data,
}: {
  readonly change: IndicatorChange;
  readonly data: Indicator;
}): JSX.Element {
  return (
    <>
      {change.calculated && <CalculatedMark />}
      {isProvisional(change.calculated ? data.latest.flag : change.flag) && (
        <ProvisionalMark />
      )}
    </>
  );
}

interface FigureProps {
  readonly page: IndicatorPage;
  readonly data: Indicator;
  readonly yearBefore: Question["year_before"];
}

/** "+2,7 % (p) en un año": the main figure is already the change of a year. */
function YearlyFigure({
  data,
}: Pick<FigureProps, "data">): JSX.Element | string {
  const change = data.yearly_change;
  if (change === null || change.value === null) {
    return capitalise(NO_DATA);
  }
  return (
    <>
      <strong>
        {keepTogether(
          `${formatSigned(change.value, data.change_decimals)} ${formatUnit(change.unit)}`,
        )}
      </strong>
      <ChangeMarks change={change} data={data} /> en un año
    </>
  );
}

/** ", −1,9 puntos* (p) en un año", ", igual* que hace un año" or, if the
    indicator has no yearly change, "; hace un año, 3,2 %". */
function SinceAYearAgo({
  data,
  yearBefore,
}: Omit<FigureProps, "page">): JSX.Element | string | null {
  const change = data.yearly_change;
  if (change === null) {
    return yearBefore.value === null
      ? null
      : keepTogether(`; hace un año, ${formatLevel(yearBefore.value, data)}`);
  }
  if (change.value === null) {
    return null;
  }
  return (
    <>
      ,{" "}
      {keepTogether(
        formatChange(
          change.value,
          change.unit,
          data.change_decimals,
        ).toLowerCase(),
      )}
      <ChangeMarks change={change} data={data} />{" "}
      {formatTerm(change.value, "un año")}
    </>
  );
}

function LevelFigure({
  page,
  data,
  yearBefore,
}: FigureProps): JSX.Element | string {
  const { value, flag } = data.latest;
  if (value === null) {
    return capitalise(NO_DATA);
  }
  return (
    <>
      <strong>{keepTogether(formatLevel(value, data))}</strong>
      {page.id === WITH_UNIT && ` ${splitUnit(data.unit).rest}`}
      {isProvisional(flag) && <ProvisionalMark />}
      <SinceAYearAgo data={data} yearBefore={yearBefore} />
    </>
  );
}

interface ItemProps {
  readonly item: Question;
  /** undefined: still loading. null: not available. */
  readonly data: Indicator | null | undefined;
  readonly onRetry: () => void;
}

function QuestionItem({ item, data, onRetry }: ItemProps): JSX.Element | null {
  const title = useRef<HTMLHeadingElement>(null);
  const page = pageOf(item.id);
  if (page === undefined) {
    return null;
  }
  return (
    <li>
      <h3 ref={title} tabIndex={-1}>
        {item.question}
      </h3>
      <p className="answer">{item.answer}</p>
      <div className="question-data">
        {data ? (
          <>
            <p className="question-figure">
              {page.figure === "yearly_change" ? (
                <YearlyFigure data={data} />
              ) : (
                <LevelFigure
                  page={page}
                  data={data}
                  yearBefore={item.year_before}
                />
              )}
            </p>
            <p className="question-source">
              <Link href={pagePath(page)}>{page.name}</Link>,{" "}
              {formatPeriod(data.latest.period)}, {data.source.name}
            </p>
          </>
        ) : (
          <PieceStatus
            name={page.name}
            data={data}
            onRetry={() => {
              // The button goes away: the focus stays in its question.
              title.current?.focus();
              onRetry();
            }}
          />
        )}
      </div>
    </li>
  );
}

interface Props {
  readonly frontPage: FrontPage | null | undefined;
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  /** Their figures are not from the same read as the answers. */
  readonly outdated: ReadonlySet<IndicatorId>;
  readonly onRetry: (id: IndicatorId) => void;
  readonly onRetryFrontPage: () => void;
}

/** The questions about the last year. The question and its answer are the texts
    of the API (rule P12); nothing here judges them. */
export default function FrontPageQuestions({
  frontPage,
  answers,
  outdated,
  onRetry,
  onRetryFrontPage,
}: Props): JSX.Element | null {
  const title = useRef<HTMLHeadingElement>(null);
  if (frontPage?.questions.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="questions-title">
      <h2 id="questions-title" ref={title} tabIndex={-1}>
        {titleOf(frontPage)}
      </h2>
      {frontPage ? (
        <ul className="questions">
          {frontPage.questions.map((item) => (
            <QuestionItem
              key={item.id}
              item={item}
              data={outdated.has(item.id) ? null : answers[item.id]}
              onRetry={() => {
                onRetry(item.id);
              }}
            />
          ))}
        </ul>
      ) : (
        <div
          className={frontPage === undefined ? "questions-place" : undefined}
        >
          <PieceStatus
            name="las preguntas"
            data={frontPage}
            onRetry={() => {
              title.current?.focus();
              onRetryFrontPage();
            }}
          />
        </div>
      )}
    </section>
  );
}
