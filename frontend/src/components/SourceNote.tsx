import type { JSX } from "react";
import type { SeriesSource } from "../api/indicator";
import { NO_DATA, capitalise, formatDay } from "../format/format";

// The legal notice of the Banco de España asks for a new window.
const LINKS: Record<
  SeriesSource["name"],
  { readonly text: string; readonly newWindow: boolean }
> = {
  Eurostat: {
    text: "Eurostat: tabla de datos (en inglés)",
    newWindow: false,
  },
  INE: { text: "INE: tabla de datos", newWindow: false },
  "Banco de España": {
    text: "Banco de España: cuadro del Boletín Estadístico (PDF, se abre en una ventana nueva)",
    newWindow: true,
  },
};

function describeUpdate({ name, updated_on: day }: SeriesSource): string {
  if (day !== null) {
    return formatDay(day);
  }
  return name === "Banco de España"
    ? "El Banco de España no la publica"
    : capitalise(NO_DATA);
}

interface Props {
  readonly source: SeriesSource;
}

export default function SourceNote({ source }: Props): JSX.Element {
  const { text, newWindow } = LINKS[source.name];
  return (
    <section aria-labelledby="source-title">
      <h2 id="source-title">Fuente</h2>
      <p>
        <a
          href={source.url}
          {...(newWindow && { target: "_blank", rel: "noopener noreferrer" })}
        >
          {text}
        </a>
      </p>
      <dl className="source">
        <dt>Serie</dt>
        <dd>
          <code>{source.series_code}</code>
        </dd>
        <dt>Última actualización de la fuente</dt>
        <dd>{describeUpdate(source)}</dd>
        <dt>Última descarga</dt>
        <dd>{formatDay(source.fetched_on)}</dd>
      </dl>
    </section>
  );
}
