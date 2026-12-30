import type { JSX } from "react";
import { useIsWide } from "../useIsWide";

const TITLE = "Cómo leer estos datos";

function Notes(): JSX.Element {
  return (
    <ul className="context-notes">
      <li>
        <h3>Marcas</h3>
        <p>* Calculado por nosotros a partir de los datos de la fuente.</p>
        <p>(p) Dato provisional: la fuente puede revisarlo.</p>
      </li>
      <li>
        <h3>Gráficos</h3>
        <p>
          Las franjas señalan las crisis de 2008, 2012 y 2020. El punto naranja
          es el último dato. Los círculos, el de justo antes de cada crisis.
        </p>
        <p>
          La referencia de la crisis de 2012 ya estaba afectada por la crisis de
          2008.
        </p>
      </li>
      <li>
        <h3>Fuentes</h3>
        <p>
          Eurostat, INE y Banco de España. La página de cada indicador enlaza a
          su tabla de datos.
        </p>
      </li>
    </ul>
  );
}

/** What the marks, the bands and the dots mean, and where the data are from. On
    a phone, folded in one line. */
export default function DataNotes(): JSX.Element {
  const isWide = useIsWide();
  return (
    <section aria-labelledby="context-title">
      {isWide ? (
        <>
          <h2 id="context-title">{TITLE}</h2>
          <Notes />
        </>
      ) : (
        <details>
          <summary>
            <h2 id="context-title">{TITLE}</h2>
          </summary>
          <Notes />
        </details>
      )}
    </section>
  );
}
