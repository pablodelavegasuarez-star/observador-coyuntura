import type { JSX } from "react";

interface Props {
  readonly onRetry: () => void;
}

export default function Unavailable({ onRetry }: Props): JSX.Element {
  return (
    <section className="card">
      <p role="alert">
        <strong>Datos no disponibles.</strong> No hemos podido obtener los datos
        en este momento.
      </p>
      <button type="button" onClick={onRetry}>
        Reintentar
      </button>
    </section>
  );
}
