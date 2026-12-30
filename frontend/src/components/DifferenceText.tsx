import type { JSX } from "react";
import type { Difference } from "../api/indicator";
import { NO_DATA, capitalise, formatChange } from "../format/format";
import { CalculatedMark } from "./Marks";

interface Props {
  readonly result: Pick<Difference, "difference" | "unit">;
  readonly decimals: number;
}

/** "−0,5 puntos*", "Igual*" (rule P15) or "Sin dato". */
export default function DifferenceText({
  result: { difference, unit },
  decimals,
}: Props): JSX.Element {
  if (difference === null) {
    return <>{capitalise(NO_DATA)}</>;
  }
  return (
    <>
      {formatChange(difference, unit, decimals)}
      <CalculatedMark />
    </>
  );
}
