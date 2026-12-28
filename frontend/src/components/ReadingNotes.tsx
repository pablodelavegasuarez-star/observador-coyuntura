import type { JSX } from "react";
import type { UnemploymentRate } from "../api/unemploymentRate";

interface Props {
  readonly data: UnemploymentRate;
}

export default function ReadingNotes({ data }: Props): JSX.Element {
  return (
    <section>
      <p className="note">
        * Variación calculada por nosotros: {data.source.name} no la publica. Se
        mide en puntos porcentuales (p. p.): pasar del 10 % al 11 % es subir 1
        p. p.
      </p>
      <p className="note">
        {data.adjustment}: sin los altibajos que se repiten cada año, como los
        del verano o la Navidad, para poder comparar un mes con otro.
      </p>
    </section>
  );
}
