import { useState, type JSX } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import PageLayout from "./components/PageLayout";
import Unavailable from "./components/Unavailable";
import UnemploymentRateScreen from "./components/UnemploymentRateScreen";

export default function App(): JSX.Element {
  const [attempt, setAttempt] = useState(0);
  const retry = (): void => {
    setAttempt((current) => current + 1);
  };

  // A new key discards the previous attempt, error included, and starts again.
  return (
    <ErrorBoundary
      key={attempt}
      fallback={
        <PageLayout>
          <Unavailable onRetry={retry} />
        </PageLayout>
      }
    >
      <UnemploymentRateScreen onRetry={retry} />
    </ErrorBoundary>
  );
}
