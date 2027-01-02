import type { JSX, ReactNode } from "react";
import type { Difference, Indicator } from "../api/indicator";
import { NO_DATA, capitalise, formatDifference } from "../format/format";
import DifferenceText from "./DifferenceText";
import LevelText from "./LevelText";
import { CalculatedMark } from "./Marks";

interface Units {
  readonly unit: string;
  readonly level_decimals: number;
  readonly change_decimals: number;
}

interface SentenceProps {
  readonly data: Units;
  readonly basis: Indicator["comparison_basis"];
  readonly title: string;
  readonly currentLabel: string;
  readonly result: Difference;
  /** After the difference: "que justo antes de la crisis". */
  readonly than: string;
}

/** What a screen reader hears of a row, in one go: the moment, the two values
    and the difference, with words instead of a sign (rule P15). */
export function ComparisonSentence({
  data,
  basis,
  title,
  currentLabel,
  result,
  than,
}: SentenceProps): JSX.Element {
  return (
    <p className="visually-hidden">
      {title}. {currentLabel},{" "}
      <LevelText value={result.current} data={data} basis={basis} />. Entonces,{" "}
      <LevelText value={result.reference} data={data} basis={basis} />.{" "}
      {result.difference === null ? (
        `Diferencia: ${NO_DATA}.`
      ) : (
        <>
          {capitalise(
            formatDifference(result, result.difference, data.change_decimals),
          )}
          <CalculatedMark /> {than}.
        </>
      )}
    </p>
  );
}

interface RowProps {
  readonly data: Units;
  readonly name: string;
  readonly detail: string;
  readonly result: Difference;
  /** After the difference: "frente a justo antes de la crisis". */
  readonly against: string;
  /** Its bar. */
  readonly children: ReactNode;
}

/** Today against another moment. It is a drawing: next to it goes its sentence. */
export function ComparisonRow({
  data,
  name,
  detail,
  result,
  against,
  children,
}: RowProps): JSX.Element {
  return (
    <div className="crisis-row" aria-hidden="true">
      <p className="crisis-name">
        <strong className="name">{name}</strong> <span>{detail}</span>
      </p>
      {children}
      <p className="crisis-difference">
        <strong>
          <DifferenceText result={result} decimals={data.change_decimals} />
        </strong>
        {result.difference !== null && <span>{against}</span>}
      </p>
    </div>
  );
}
