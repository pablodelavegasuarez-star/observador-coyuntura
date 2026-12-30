import type { JSX } from "react";

/** What the marks, the bands and the dots mean, and where the data are from. */
export default function FrontPageContext(): JSX.Element {
  return (
    <section aria-labelledby="context-title">
      <h2 id="context-title">Cómo leer estos datos</h2>
      <ul className="context-notes">
        <li>
          <h3>Marcas</h3>
          <p>* Calculado por nosotros a partir de los datos de la fuente.</p>
          <p>(p) Dato provisional: la fuente puede revisarlo.</p>
        </li>
        <li>
          <h3>Gráficos</h3>
          <p>
            Las franjas señalan las crisis de 2008, 2012 y 2020. El punto
            naranja es el último dato. Los círculos, el de justo antes de cada
            crisis.
          </p>
          <p>
            La referencia de la crisis de 2012 ya estaba afectada por la crisis
            de 2008.
          </p>
        </li>
        <li>
          <h3>Fuentes</h3>
          <p>
            Eurostat, INE y Banco de España. La página de cada indicador enlaza
            a su tabla de datos.
          </p>
        </li>
      </ul>
    </section>
  );
}
