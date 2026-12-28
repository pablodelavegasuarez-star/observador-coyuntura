import type { JSX } from "react";
import { Link } from "wouter";
import type { FrontPage } from "../api/indicator";
import { formatDay, keepTogether } from "../format/format";
import { pageOf, pagePath } from "../pages";
import PieceStatus from "./PieceStatus";

interface Props {
  readonly frontPage: FrontPage | null | undefined;
  readonly onRetry: () => void;
}

type Update = FrontPage["latest_updates"][number];

interface Day {
  readonly day: string;
  readonly items: Update[];
}

/** Joins those of the same day that come one after another. It never moves
    any: the order is that of the API. */
function byDay(updates: readonly Update[]): readonly Day[] {
  const days: Day[] = [];
  for (const item of updates) {
    const last = days.at(-1);
    if (last?.day === item.first_captured_on) {
      last.items.push(item);
    } else {
      days.push({ day: item.first_captured_on, items: [item] });
    }
  }
  return days;
}

/** The last five new values, in the order and with the texts of the API. */
export default function LatestUpdates({
  frontPage,
  onRetry,
}: Props): JSX.Element {
  return (
    <section aria-labelledby="updates-title">
      <h2 id="updates-title">Últimas actualizaciones</h2>
      <p className="note">Con el día en que nos llegó cada dato.</p>
      {frontPage ? (
        frontPage.latest_updates.length === 0 ? (
          <p>Sin dato.</p>
        ) : (
          <div className="updates">
            {byDay(frontPage.latest_updates).map(({ day, items }) => (
              <div key={items[0]?.id}>
                <h3>
                  <time dateTime={day}>{formatDay(day)}</time>
                </h3>
                <ul>
                  {items.map(({ id, headline }) => {
                    const page = pageOf(id);
                    return (
                      page && (
                        <li key={id}>
                          <Link href={pagePath(page)}>
                            {keepTogether(headline)}
                          </Link>
                        </li>
                      )
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className={frontPage === undefined ? "updates" : undefined}>
          <PieceStatus
            name="las últimas actualizaciones"
            data={frontPage}
            onRetry={onRetry}
          />
        </div>
      )}
    </section>
  );
}
