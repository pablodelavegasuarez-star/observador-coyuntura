import type { JSX } from "react";
import type { SeriesSource } from "../api/unemploymentRate";
import { NO_DATA, formatDay } from "../format/format";

interface Props {
  readonly source: SeriesSource;
}

export default function SourceNote({ source }: Props): JSX.Element {
  return (
    <section className="card" aria-labelledby="source-title">
      <h2 id="source-title">Fuente</h2>
      <p>
        <a href={source.url}>{source.name}: tabla de datos (en inglés)</a>
      </p>
      <dl className="source">
        <dt>Serie</dt>
        <dd>
          <code>{source.series_code}</code>
        </dd>
        <dt>Última actualización de la fuente</dt>
        <dd>
          {source.updated_on === null ? NO_DATA : formatDay(source.updated_on)}
        </dd>
        <dt>Última descarga</dt>
        <dd>{formatDay(source.fetched_on)}</dd>
      </dl>
    </section>
  );
}
