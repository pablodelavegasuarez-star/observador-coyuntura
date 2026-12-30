import { useState, type JSX } from "react";
import { Link } from "wouter";
import type { Indicator, IndicatorId } from "../api/indicator";
import { BLOCKS, INDEX_NAME, INDEX_PATH } from "../pages";
import IndicatorCards from "./IndicatorCard";

interface Props {
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  readonly onRetry: (id: IndicatorId) => void;
}

/** A button for each block and the cards of the chosen one. The choice is only
    kept here: on coming back, it starts again with the first one. */
export default function BlockCards({ answers, onRetry }: Props): JSX.Element {
  const [chosen, setChosen] = useState(BLOCKS[0]);
  return (
    <section aria-labelledby="indicators-title">
      <h2 id="indicators-title">{INDEX_NAME}, por bloques</h2>
      <div className="block-buttons" role="group" aria-label="Bloque">
        {BLOCKS.map((block) => (
          <button
            key={block.anchor}
            type="button"
            aria-pressed={block === chosen}
            onClick={() => {
              setChosen(block);
            }}
          >
            {block.name}
          </button>
        ))}
      </div>
      {chosen && (
        <IndicatorCards {...chosen} answers={answers} onRetry={onRetry} />
      )}
      <p className="see-all">
        <Link href={INDEX_PATH}>Ver todos en una página</Link>
      </p>
    </section>
  );
}
