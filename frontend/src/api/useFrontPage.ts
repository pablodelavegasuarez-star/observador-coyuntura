import { useEffect, useRef, useState } from "react";
import { FIXED_IDS, INDICATOR_PAGES } from "../pages";
import type { FrontPage, Indicator, IndicatorId } from "./indicator";
import { TIME_LIMIT_MS } from "./loadAnswer";
import { loadFrontPage, loadIndicator } from "./requests";

/** With the front page itself, six requests at once: the free server answers
    them almost one by one, so the first ones asked arrive first. */
export const INDICATORS_AT_ONCE = 5;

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

  /** Asks for them in order, a few at a time. The queue can be reordered while
      it advances. All share one time limit: if there is no connection, the last
      ones do not wait for the limit of the first ones. */
  const askAll = async (
    queue: IndicatorId[],
    receive: (id: IndicatorId, answer: Indicator | null) => void,
  ): Promise<void> => {
    const stop = new AbortController();
    const abort = (): void => {
      stop.abort();
    };
    const limit = setTimeout(abort, TIME_LIMIT_MS);
    cancelled.addEventListener("abort", abort);
    const askInTurn = async (): Promise<void> => {
      let id = queue.shift();
      while (id !== undefined && !cancelled.aborted) {
        receive(id, await loadIndicator(id, stop.signal));
        id = queue.shift();
      }
    };
    await Promise.all(Array.from({ length: INDICATORS_AT_ONCE }, askInTurn));
    clearTimeout(limit);
    cancelled.removeEventListener("abort", abort);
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
    await askAll([...IDS], (id, answer) => {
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
      await Promise.all([askFrontPage(), askAll(queue, receive)]);
      await checkTexts();
    },
    retry: async (id) => {
      update({ answers: { ...shown.answers, [id]: undefined } });
      await askAll([id], receive);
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
