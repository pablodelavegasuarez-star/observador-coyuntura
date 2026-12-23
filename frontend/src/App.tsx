import { useState, type JSX } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import Unavailable from "./components/Unavailable";
import UnemploymentRateScreen from "./components/UnemploymentRateScreen";

export default function App(): JSX.Element {
  const [attempt, setAttempt] = useState(0);
  const retry = (): void => {
    setAttempt((current) => current + 1);
  };

  // A new key discards the previous attempt, error included, and starts again.
  return (
    <main>
      <h1>Observador de coyuntura</h1>
      <ErrorBoundary key={attempt} fallback={<Unavailable onRetry={retry} />}>
        <UnemploymentRateScreen onRetry={retry} />
      </ErrorBoundary>
    </main>
  );
}
