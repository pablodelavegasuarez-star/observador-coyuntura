import type { JSX } from "react";

interface Props {
  /** What could not be shown, for the button: "Reintentar: PIB". */
  readonly name: string;
  /** undefined: still loading. null: not available. */
  readonly data: null | undefined;
  readonly onRetry: () => void;
}

/** Loading or error of one piece of the front page. It is not announced aloud:
    there can be twenty at once, and the header already says it. */
export default function PieceStatus({
  name,
  data,
  onRetry,
}: Props): JSX.Element {
  return data === undefined ? (
    <p className="piece-status">Cargando…</p>
  ) : (
    <div className="piece-status">
      <p>No disponible.</p>
      <button type="button" onClick={onRetry}>
        Reintentar<span className="visually-hidden">: {name}</span>
      </button>
    </div>
  );
}
