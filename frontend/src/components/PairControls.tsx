import type { JSX } from "react";
import {
  PROPOSED_PAIRS,
  choose,
  isSamePair,
  type Pair,
  type Side,
} from "../facePair";
import { BLOCKS, INDICATOR_PAGES } from "../pages";

const SIDES = [
  { side: "arriba", label: "Arriba" },
  { side: "abajo", label: "Abajo" },
] as const satisfies readonly { side: Side; label: string }[];

interface Props {
  readonly pair: Pair;
  readonly onChoose: (pair: Pair) => void;
}

/** The two lists, with the 15 indicators by blocks, and the proposed pairs. */
export default function PairControls({ pair, onChoose }: Props): JSX.Element {
  return (
    <>
      <div className="face-choices">
        {SIDES.map(({ side, label }) => (
          <label key={side}>
            {label}
            <select
              value={pair[side].slug}
              onChange={({ target }) => {
                const page = INDICATOR_PAGES.find(
                  ({ slug }) => slug === target.value,
                );
                if (page !== undefined) {
                  onChoose(choose(pair, side, page));
                }
              }}
            >
              {BLOCKS.map(({ name, anchor, pages }) => (
                <optgroup key={anchor} label={name}>
                  {pages.map((page) => (
                    <option key={page.slug} value={page.slug}>
                      {page.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p id="face-proposed" className="face-proposed">
        O prueba con una de estas
      </p>
      <div className="face-pairs" role="group" aria-labelledby="face-proposed">
        {PROPOSED_PAIRS.map(({ name, pair: proposed }) => (
          <button
            key={name}
            type="button"
            aria-pressed={isSamePair(proposed, pair)}
            onClick={() => {
              onChoose(proposed);
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </>
  );
}
