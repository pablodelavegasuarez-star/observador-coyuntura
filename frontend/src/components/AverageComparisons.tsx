import type { JSX } from "react";
import type { Indicator } from "../api/indicator";
import { PERIOD_WORDS } from "../format/format";
import { useIsWide } from "../useIsWide";
import DifferenceText from "./DifferenceText";

const TITLE = "¿Y si comparamos medias?";

interface Props {
  readonly data: Indicator;
}

function Averages({ data }: Props): JSX.Element {
  const { one, many, inAYear } = PERIOD_WORDS[data.frequency];
  const year = `${String(inAYear)} ${many}`;
  return (
    <>
      <p>
        Arriba comparamos un solo {one} con otro. Aquí, la media de los últimos{" "}
        {year} con la de los {year} hasta justo antes de cada crisis. Pueden no
        coincidir cuando el dato estaba cambiando deprisa.
      </p>
      <dl className="facts averages">
        {data.comparisons.map(({ label, average }) => (
          <div key={label}>
            <dt className="name">Crisis de {label}</dt>
            <dd>
              <strong>
                <DifferenceText
                  result={average}
                  decimals={data.change_decimals}
                  capital
                />
              </strong>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Average against average. On a phone, folded in one line. */
export default function AverageComparisons({ data }: Props): JSX.Element {
  const isWide = useIsWide();
  return (
    <section className="minor" aria-labelledby="averages-title">
      {isWide ? (
        <>
          <h2 id="averages-title">{TITLE}</h2>
          <Averages data={data} />
        </>
      ) : (
        <details>
          <summary>
            <h2 id="averages-title">{TITLE}</h2>
          </summary>
          <Averages data={data} />
        </details>
      )}
    </section>
  );
}
