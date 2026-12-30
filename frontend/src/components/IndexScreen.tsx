import { useEffect, useState, type JSX } from "react";
import { Link } from "wouter";
import type { IndicatorList } from "../api/indicator";
import { loadIndicatorList } from "../api/requests";
import { INDICATOR_PAGES, pagePath } from "../pages";
import Loading from "./Loading";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";
import Unavailable from "./Unavailable";

interface Props {
  readonly onRetry: () => void;
}

function Blocks({ list }: { readonly list: IndicatorList }): JSX.Element {
  const blocks = [...new Set(list.indicators.map(({ block }) => block))];
  return (
    <div className="blocks">
      {blocks.map((block) => (
        <section key={block}>
          <h2>{block}</h2>
          <ul>
            {list.indicators.map(({ id, name, block: own }) => {
              // The groups of the unemployment rate have no page of their own.
              const page = INDICATOR_PAGES.find((item) => item.id === id);
              return (
                own === block &&
                page && (
                  <li key={id}>
                    <Link className="name" href={pagePath(page)}>
                      {name}
                    </Link>
                  </li>
                )
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** One attempt to get the list. To retry, mount it again. */
export default function IndexScreen({ onRetry }: Props): JSX.Element {
  // undefined: still loading. null: not available.
  const [list, setList] = useState<IndicatorList | null | undefined>();

  useEffect(() => {
    const attempt = new AbortController();
    void loadIndicatorList(attempt.signal).then((answer) => {
      if (!attempt.signal.aborted) {
        setList(answer);
      }
    });
    return () => {
      attempt.abort();
    };
  }, []);

  return (
    <PageLayout header={<PageHeading>Indicadores</PageHeading>}>
      {list === undefined && <Loading />}
      {list === null && <Unavailable onRetry={onRetry} />}
      {list && <Blocks list={list} />}
    </PageLayout>
  );
}
