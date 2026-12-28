import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import {
  NO_DATA,
  PERIOD_WORDS,
  capitalise,
  formatDifference,
} from "../format/format";
import HistoryBar from "./HistoryBar";
import { CalculatedMark } from "./Marks";

interface Props {
  readonly data: Indicator;
}

export default function CrisisComparisons({ data }: Props): JSX.Element {
  const { many, inAYear } = PERIOD_WORDS[data.frequency];
  const decimals = data.change_decimals;
  return (
    <section aria-labelledby="crisis-title">
      <h2 id="crisis-title">Hoy frente a las crisis</h2>
      <HistoryBar data={data} />
      <ul className="comparisons">
        {data.comparisons.map(({ label, point, average }) => (
          <li key={label}>
            <p>
              {point.difference === null ? (
                `Frente a justo antes de la crisis de ${label}: ${NO_DATA}`
              ) : (
                <>
                  <strong>
                    {capitalise(
                      formatDifference(point, point.difference, decimals),
                    )}
                    <CalculatedMark />
                  </strong>{" "}
                  que justo antes de la crisis de {label}
                </>
              )}
            </p>
            <p className="note">
              Con la media de {inAYear} {many}:{" "}
              {average.difference === null ? (
                NO_DATA
              ) : (
                <>
                  {formatDifference(average, average.difference, decimals)}
                  <CalculatedMark />
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
      <p className="note">
        La referencia de 2011 ya estaba afectada por la crisis de 2008.
      </p>
    </section>
  );
}
