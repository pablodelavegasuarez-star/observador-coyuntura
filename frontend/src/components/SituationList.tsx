import type { JSX } from "react";
import { isPlaceable, type Placeable } from "../api/situation";
import { TREND_TEXTS, goodOrBad } from "../format/situationTexts";
import { NameLink, type MomentProps } from "./SituationNames";

const GROUPS = [
  { trend: "better", title: "Han ido a mejor" },
  { trend: "same", title: "Casi igual que hace un año" },
  { trend: "worse", title: "Han ido a peor" },
] as const;

/** From 0 to 100: the position, and a line from that of a year before. */
function PositionBar({ item }: { readonly item: Placeable }): JSX.Element {
  const { position, position_year_before: before } = item;
  return (
    <div className="position-bar" aria-hidden="true">
      <div>
        <span
          className="position-line"
          style={{
            left: `${String(Math.min(position, before))}%`,
            right: `${String(100 - Math.max(position, before))}%`,
          }}
        />
        <span
          className="position-dot"
          style={{ left: `${String(position)}%` }}
        />
      </div>
    </div>
  );
}

/** The same as the map, where the map does not fit. */
export default function SituationList({
  names,
  moment,
}: MomentProps): JSX.Element {
  const items = moment.indicators.filter(isPlaceable);
  return (
    <div className="situation-list">
      <div className="list-key">
        <p className="list-ends" aria-hidden="true">
          <span>← Peor que de costumbre</span>
          <span>Mejor →</span>
        </p>
        <p className="note">
          El punto es el momento elegido; la línea, lo que se ha movido en un
          año
        </p>
      </div>
      {GROUPS.map(({ trend, title }) => {
        const group = items
          .filter((item) => item.trend === trend)
          .sort((a, b) => b.position - a.position);
        return (
          <section key={trend} aria-labelledby={`trend-${trend}`}>
            <h3 id={`trend-${trend}`}>
              {title} ({moment.counts[trend]})
            </h3>
            {group.length === 0 ? (
              <p>Ninguno</p>
            ) : (
              <ul>
                {group.map((item) => (
                  <li key={item.id} className={item.is_good ? "good" : "bad"}>
                    <span className="name">
                      <NameLink id={item.id} names={names} />
                    </span>
                    <span className="list-state">
                      <span className="visually-hidden">: </span>
                      {goodOrBad(item.is_good)}
                      <span className="visually-hidden">
                        , {TREND_TEXTS[trend]}
                      </span>
                    </span>
                    <PositionBar item={item} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
