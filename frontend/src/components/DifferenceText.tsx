import type { JSX } from "react";
import type { Difference } from "../api/indicator";
import { NO_DATA, formatDifference } from "../format/format";
import { CalculatedMark } from "./Marks";

interface Props {
  readonly result: Difference;
  readonly decimals: number;
}

/** "0,5 puntos menos*", "igual*" or "sin dato". */
export default function DifferenceText({
  result,
  decimals,
}: Props): JSX.Element {
  return result.difference === null ? (
    <>{NO_DATA}</>
  ) : (
    <>
      {formatDifference(result, result.difference, decimals)}
      <CalculatedMark />
    </>
  );
}
