import { useEffect, useRef, useState, type JSX } from "react";
import { useLocation, useSearch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import FrontPageScreen from "./components/FrontPageScreen";
import IndexScreen from "./components/IndexScreen";
import IndicatorScreen from "./components/IndicatorScreen";
import NotFoundScreen from "./components/NotFoundScreen";
import PageHeading from "./components/PageHeading";
import PageLayout from "./components/PageLayout";
import Unavailable from "./components/Unavailable";
import { FRONT_NAME, findPage, type Page } from "./pages";

/** On another page, move the focus to its heading, so that a screen reader
    reads it, and go to the top. Choosing a group is the same page: the focus
    and the position stay. */
function usePageArrival(pageKey: string, address: string): void {
  const previous = useRef<string | null>(null);
  const goesBack = useRef(false);

  useEffect(() => {
    const remember = (): void => {
      goesBack.current = true;
    };
    // Capture: before the router hears it and draws the page.
    window.addEventListener("popstate", remember, { capture: true });
    return () => {
      window.removeEventListener("popstate", remember, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (previous.current !== null && previous.current !== pageKey) {
      document.querySelector("h1")?.focus({ preventScroll: true });
      // With the back button the position is up to the browser, which only gets
      // it right if the page is already as long as it was.
      if (!goesBack.current) {
        window.scrollTo(0, 0);
      }
    }
    previous.current = pageKey;
    goesBack.current = false;
  }, [pageKey, address]);
}

/** Heading if the page cannot be drawn. */
function headingOf(page: Page): string {
  if (page.kind === "indicator") {
    return page.page.name;
  }
  return page.kind === "front" ? FRONT_NAME : "Indicadores";
}

export default function App(): JSX.Element {
  const [path] = useLocation();
  const search = useSearch();
  const [attempt, setAttempt] = useState(0);
  const page = findPage(path);
  usePageArrival(page.key, `${path}?${search}`);

  const retry = (): void => {
    setAttempt((current) => current + 1);
  };

  // A new key discards the previous page or attempt, error included.
  return (
    <ErrorBoundary
      key={`${page.key} ${String(attempt)}`}
      fallback={
        <PageLayout header={<PageHeading>{headingOf(page)}</PageHeading>}>
          <Unavailable onRetry={retry} />
        </PageLayout>
      }
    >
      {page.kind === "front" && <FrontPageScreen />}
      {page.kind === "indicator" && <IndicatorScreen page={page.page} />}
      {page.kind === "index" && <IndexScreen onRetry={retry} />}
      {page.kind === "not-found" && <NotFoundScreen />}
    </ErrorBoundary>
  );
}
