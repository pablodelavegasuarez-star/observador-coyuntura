import { useEffect, useRef, useState } from "react";
import { INDICATOR_PAGES } from "../pages";
import { askInTurn } from "./askInTurn";
import type { FrontPage, Indicator, IndicatorId } from "./indicator";
import { loadFrontPage } from "./requests";

interface Shown {
  /** undefined: still loading. null: not available. */
  readonly frontPage: FrontPage | null | undefined;
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  /** Those whose figures are from an earlier read than the texts. */
  readonly outdated: ReadonlySet<IndicatorId>;
}

interface Visit {
  readonly start: () => Promise<void>;
  readonly retry: (id: IndicatorId) => Promise<void>;
  readonly retryFrontPage: () => Promise<void>;
}

const NOTHING: Shown = {
  frontPage: undefined,
  answers: {},
  outdated: new Set(),
};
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

  const receive = (
    id: IndicatorId,
    answer: Indicator | null | undefined,
  ): void => {
    update({
      answers: { ...shown.answers, [id]: answer },
      outdated: new Set([...shown.outdated].filter((item) => item !== id)),
    });
  };

  /** Reads the 15 again and changes them at the same time as the texts. One that
      fails keeps the figures it had, but they no longer go with the texts. */
  const showTogether = async (frontPage: FrontPage): Promise<void> => {
    const fresh: Partial<Record<IndicatorId, Indicator>> = {};
    await askInTurn([...IDS], cancelled, (id, answer) => {
      if (answer !== null) {
        fresh[id] = answer;
      }
    });
    update({
      frontPage,
      answers: { ...shown.answers, ...fresh },
      outdated: new Set(IDS.filter((id) => fresh[id] === undefined)),
    });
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
    await showTogether(again);
  };

  return {
    start: async () => {
      const queue = [...IDS];
      const askFrontPage = async (): Promise<void> => {
        const frontPage = await loadFrontPage(cancelled);
        update({ frontPage });
        // Those that are seen first go before the rest of the 15.
        const first = [
          frontPage?.lead,
          ...(frontPage?.questions ?? []),
          ...(frontPage?.unusual ?? []),
        ].map((item) => item?.id);
        const turn = (id: IndicatorId): number =>
          first.includes(id) ? first.indexOf(id) : first.length;
        queue.sort((a, b) => turn(a) - turn(b));
      };
      await Promise.all([askFrontPage(), askInTurn(queue, cancelled, receive)]);
      await checkTexts();
    },
    retry: async (id) => {
      receive(id, undefined);
      await askInTurn([id], cancelled, receive);
      await checkTexts();
    },
    retryFrontPage: async () => {
      update({ frontPage: undefined });
      const frontPage = await loadFrontPage(cancelled);
      if (frontPage === null) {
        update({ frontPage });
        return;
      }
      // The figures on the page were read before these texts.
      await showTogether(frontPage);
      await checkTexts();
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
