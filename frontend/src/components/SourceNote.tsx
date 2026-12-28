import type { JSX } from "react";
import type { SeriesSource } from "../api/indicator";
import { NO_DATA, formatDay } from "../format/format";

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

/** A date in one piece: it goes whole to the next line. */
function Day({ day }: { readonly day: string }): JSX.Element {
  return <span className="unbroken">{formatDay(day)}</span>;
}

interface Props {
  readonly source: SeriesSource;
}

/** Footnote. Without a visible heading, its name is for screen readers. */
export default function SourceNote({ source }: Props): JSX.Element {
  const { name, url, updated_on: updatedOn, fetched_on: fetchedOn } = source;
  const { text, newWindow } = LINKS[name];
  const missing =
    name === "Banco de España" ? "el Banco de España no la publica" : NO_DATA;
  return (
    <section className="source" aria-label="Fuente">
      <p>
        Fuente:{" "}
        <a
          href={url}
          {...(newWindow && { target: "_blank", rel: "noopener noreferrer" })}
        >
          {text}
        </a>
        . Serie: {source.series_code}. Última actualización de la fuente:{" "}
        {updatedOn === null ? missing : <Day day={updatedOn} />}. Última
        descarga: <Day day={fetchedOn} />.
      </p>
    </section>
  );
}
