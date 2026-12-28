import type { JSX } from "react";
import {
  shortChange,
  type Indicator,
  type SeriesSource,
} from "../api/indicator";
import {
  NO_DATA,
  capitalise,
  formatDay,
  isProvisional,
} from "../format/format";
import HistoryDetails from "./HistoryDetails";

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

/** Four facts side by side; on a phone, a small note with all of them in a
    row. */
function Source({ source }: { readonly source: SeriesSource }): JSX.Element {
  const { name, url, updated_on: updatedOn, fetched_on: fetchedOn } = source;
  const { text, newWindow } = LINKS[name];
  const missing =
    name === "Banco de España"
      ? "el Banco de España no publica la fecha"
      : NO_DATA;
  return (
    <dl className="facts source">
      <div>
        <dt>Fuente</dt>
        <dd>
          <a
            href={url}
            {...(newWindow && { target: "_blank", rel: "noopener noreferrer" })}
          >
            {text}
          </a>
        </dd>
      </div>
      <div>
        <dt>Serie</dt>
        <dd>{source.series_code}</dd>
      </div>
      <div>
        <dt>Actualizado por la fuente</dt>
        <dd>
          {updatedOn === null ? capitalise(missing) : <Day day={updatedOn} />}
        </dd>
      </div>
      <div>
        <dt>Descargado por nosotros</dt>
        <dd>
          <Day day={fetchedOn} />
        </dd>
      </div>
    </dl>
  );
}

interface Props {
  readonly data: Indicator;
}

/** Where the data come from, the data themselves, and what the marks mean. */
export default function DataUsed({ data }: Props): JSX.Element {
  const hasProvisional = [
    data.latest.flag,
    shortChange(data)?.flag ?? null,
    data.yearly_change?.flag ?? null,
  ].some(isProvisional);
  return (
    <section className="minor" aria-labelledby="data-title">
      <h2 id="data-title">Qué datos hemos usado</h2>
      <Source source={data.source} />
      <HistoryDetails data={data} />
      <p className="note">
        * Calculado por nosotros a partir de los datos de la fuente.
      </p>
      {hasProvisional && (
        <p className="note">(p) Dato provisional: la fuente puede revisarlo.</p>
      )}
    </section>
  );
}
