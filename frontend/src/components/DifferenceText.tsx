import type { JSX } from "react";
import type { Difference } from "../api/indicator";
import { NO_DATA, capitalise, formatDifference } from "../format/format";
import { CalculatedMark } from "./Marks";

interface Props {
  readonly result: Difference;
  readonly decimals: number;
  /** At the beginning of a text: "Igual*". */
  readonly capital?: boolean;
}

/** "0,5 puntos menos*", "igual*" or "sin dato". */
export default function DifferenceText({
  result,
  decimals,
  capital = false,
}: Props): JSX.Element {
  const text =
    result.difference === null
      ? NO_DATA
      : formatDifference(result, result.difference, decimals);
  return (
    <>
      {capital ? capitalise(text) : text}
      {result.difference !== null && <CalculatedMark />}
    </>
  );
}
