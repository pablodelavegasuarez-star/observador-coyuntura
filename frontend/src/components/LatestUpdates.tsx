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
          <ul className="updates">
            {frontPage.latest_updates.map((item) => {
              const page = pageOf(item.id);
              return (
                page && (
                  <li key={item.id}>
                    <Link href={pagePath(page)}>
                      {keepTogether(item.headline)}
                    </Link>
                    <time dateTime={item.first_captured_on}>
                      {formatDay(item.first_captured_on)}
                    </time>
                  </li>
                )
              );
            })}
          </ul>
        )
      ) : (
        <div className={frontPage === undefined ? "updates-place" : undefined}>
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
