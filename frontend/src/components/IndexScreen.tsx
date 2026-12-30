import type { JSX } from "react";
import { useIndicators } from "../api/useIndicators";
import { BLOCKS, INDEX_NAME, INDICATOR_PAGES } from "../pages";
import DataNotes from "./DataNotes";
import IndicatorCards from "./IndicatorCard";
import Loading from "./Loading";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";

const IDS = INDICATOR_PAGES.map(({ id }) => id);

/** All the indicators at once, by blocks, with the cards of the front page. */
export default function IndexScreen(): JSX.Element {
  const { answers, retry } = useIndicators(IDS);
  return (
    <div className="index with-cards bands">
      <PageLayout
        header={
          <>
            <PageHeading>{INDEX_NAME}</PageHeading>
            <nav aria-label="Bloques">
              <ul className="block-links">
                {BLOCKS.map(({ name, anchor }) => (
                  <li key={anchor}>
                    <a href={`#${anchor}`}>{name}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="index-status">
              {Object.keys(answers).length === 0 && <Loading />}
            </div>
          </>
        }
        context={<DataNotes />}
      >
        {BLOCKS.map(({ name, anchor, pages }) => (
          <section key={anchor} aria-labelledby={anchor}>
            <h2 id={anchor}>{name}</h2>
            <IndicatorCards
              name={name}
              pages={pages}
              answers={answers}
              onRetry={retry}
              withMeasures
            />
          </section>
        ))}
      </PageLayout>
    </div>
  );
}
