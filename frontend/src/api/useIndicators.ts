import { useEffect, useRef, useState } from "react";
import type { Indicator, IndicatorId } from "./indicator";
import { loadIndicator } from "./requests";

type Answers = Partial<Record<IndicatorId, Indicator | null>>;

interface Indicators {
  /** Missing: still loading. null: not available. */
  readonly answers: Answers;
  readonly retry: (id: IndicatorId) => void;
}

/** Asks for each indicator on its own: if one fails, the others go on. The
    ids are those of the first render; another page mounts it again. */
export function useIndicators(ids: readonly IndicatorId[]): Indicators {
  const [initialIds] = useState(ids);
  const [answers, setAnswers] = useState<Answers>({});
  const visit = useRef<AbortSignal | null>(null);

  const ask = (id: IndicatorId, signal: AbortSignal): void => {
    void loadIndicator(id, signal).then((answer) => {
      if (!signal.aborted) {
        setAnswers((current) => ({ ...current, [id]: answer }));
      }
    });
  };

  useEffect(() => {
    const controller = new AbortController();
    visit.current = controller.signal;
    for (const id of initialIds) {
      ask(id, controller.signal);
    }
    return () => {
      controller.abort();
    };
  }, [initialIds]);

  const retry = (id: IndicatorId): void => {
    if (visit.current !== null) {
      setAnswers((current) => ({ ...current, [id]: undefined }));
      ask(id, visit.current);
    }
  };
  return { answers, retry };
}
