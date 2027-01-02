import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import { formatLevel } from "../format/format";
import { CalculatedMark } from "./Marks";

interface Props {
  readonly value: number | null;
  /** How it is written. */
  readonly data: { readonly unit: string; readonly level_decimals: number };
  readonly basis: Indicator["comparison_basis"];
}

/** "10,3 %" or, with averages, "56.427*": the source publishes the figures, and
    the averages are ours (rule P3). */
export default function LevelText({ value, data, basis }: Props): JSX.Element {
  return (
    <>
      {formatLevel(value, data)}
      {basis === "average" && value !== null && <CalculatedMark />}
    </>
  );
}
