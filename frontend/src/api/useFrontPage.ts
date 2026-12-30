import { useEffect, useRef, useState } from "react";
import { FIXED_IDS, INDICATOR_PAGES } from "../pages";
import { askInTurn } from "./askInTurn";
import type { FrontPage, Indicator, IndicatorId } from "./indicator";
import { loadFrontPage } from "./requests";

interface Shown {
  /** undefined: still loading. null: not available. */
  readonly frontPage: FrontPage | null | undefined;
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
}

interface Visit {
  readonly start: () => Promise<void>;
  readonly retry: (id: IndicatorId) => Promise<void>;
  readonly retryFrontPage: () => Promise<void>;
}

const NOTHING: Shown = { frontPage: undefined, answers: {} };
const IDS = INDICATOR_PAGES.map(({ id }) => id);

function isSame(one: FrontPage, other: FrontPage): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

function createVisit(
  cancelled: AbortSignal,
  show: (shown: Shown) => void,
): Visit {
  let shown = NOTHING;
  const update = (change: Partial<Shown>): void => {
    shown = { ...shown, ...change };
    if (!cancelled.aborted) {
      show(shown);
    }
  };

  const receive = (id: IndicatorId, answer: Indicator | null): void => {
    update({ answers: { ...shown.answers, [id]: answer } });
  };

  /** The texts and the figures come from different reads of the database. If
      the texts are still the same after reading the figures, they go together.
      If not, an ingestion has finished in between: everything is read once
      more and changed at the same time. */
  const checkTexts = async (): Promise<void> => {
    if (!shown.frontPage || cancelled.aborted) {
      return;
    }
    const again = await loadFrontPage(cancelled);
    if (again === null || isSame(again, shown.frontPage)) {
      return;
    }
    const fresh: Partial<Record<IndicatorId, Indicator>> = {};
    await askInTurn([...IDS], cancelled, (id, answer) => {
      if (answer !== null) {
        fresh[id] = answer;
      }
    });
    update({ frontPage: again, answers: { ...shown.answers, ...fresh } });
  };

  return {
    start: async () => {
      const queue = [...new Set<IndicatorId>([...FIXED_IDS, ...IDS])];
      const askFrontPage = async (): Promise<void> => {
        const frontPage = await loadFrontPage(cancelled);
        update({ frontPage });
        // The highlighted ones go before the rest of the 15.
        const first = new Set(
          [frontPage?.lead, ...(frontPage?.unusual ?? [])].map(
            (item) => item?.id,
          ),
        );
        queue.sort((a, b) => Number(first.has(b)) - Number(first.has(a)));
      };
      await Promise.all([askFrontPage(), askInTurn(queue, cancelled, receive)]);
      await checkTexts();
    },
    retry: async (id) => {
      update({ answers: { ...shown.answers, [id]: undefined } });
      await askInTurn([id], cancelled, receive);
      await checkTexts();
    },
    retryFrontPage: async () => {
      update({ frontPage: undefined });
      update({ frontPage: await loadFrontPage(cancelled) });
    },
  };
}

interface FrontPageData extends Shown {
  readonly retry: (id: IndicatorId) => void;
  readonly retryFrontPage: () => void;
}

/** The data of the front page: each indicator is asked for once. */
export function useFrontPage(): FrontPageData {
  const [shown, setShown] = useState(NOTHING);
  const visit = useRef<Visit | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    visit.current = createVisit(controller.signal, setShown);
    void visit.current.start();
    return () => {
      controller.abort();
    };
  }, []);

  return {
    ...shown,
    retry: (id) => {
      void visit.current?.retry(id);
    },
    retryFrontPage: () => {
      void visit.current?.retryFrontPage();
    },
  };
}
