import { useEffect, useRef, useState, type JSX } from "react";
import { useLocation, useSearch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import FaceToFaceScreen from "./components/FaceToFaceScreen";
import FrontPageScreen from "./components/FrontPageScreen";
import IndexScreen from "./components/IndexScreen";
import IndicatorScreen from "./components/IndicatorScreen";
import NotFoundScreen from "./components/NotFoundScreen";
import PageHeading from "./components/PageHeading";
import PageLayout from "./components/PageLayout";
import RadiographyScreen from "./components/RadiographyScreen";
import SituationScreen from "./components/SituationScreen";
import Unavailable from "./components/Unavailable";
import {
  FACE_NAME,
  FRONT_NAME,
  INDEX_NAME,
  RADIOGRAPHY_NAME,
  SITUATION_NAME,
  findPage,
  type Page,
} from "./pages";

function currentAddress(): string {
  return `${window.location.pathname}${window.location.search}`;
}

/** On another page, move the focus to its heading, so that a screen reader
    reads it, and go to the top. Choosing a group, a moment or another pair is the
    same page: the focus and the position stay. */
function usePageArrival(pageKey: string, address: string): void {
  const previous = useRef<string | null>(null);
  const shown = useRef("");
  const goesBack = useRef(false);

  useEffect(() => {
    const remember = (): void => {
      // A link to a place of the same page ("#vivienda") is heard here too, and
      // it draws nothing: it must not count for the next page.
      goesBack.current = shown.current !== currentAddress();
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
    shown.current = currentAddress();
    goesBack.current = false;
  }, [pageKey, address]);
}

/** Heading if the page cannot be drawn. */
function headingOf(page: Page): string {
  if (page.kind === "indicator") {
    return page.page.name;
  }
  if (page.kind === "situation") {
    return SITUATION_NAME;
  }
  if (page.kind === "radiography") {
    return RADIOGRAPHY_NAME;
  }
  if (page.kind === "face-to-face") {
    return FACE_NAME;
  }
  return page.kind === "front" ? FRONT_NAME : INDEX_NAME;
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
      {page.kind === "index" && <IndexScreen />}
      {page.kind === "situation" && <SituationScreen />}
      {page.kind === "radiography" && <RadiographyScreen />}
      {page.kind === "face-to-face" && <FaceToFaceScreen />}
      {page.kind === "not-found" && <NotFoundScreen />}
    </ErrorBoundary>
  );
}
