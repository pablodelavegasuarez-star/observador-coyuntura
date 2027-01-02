import type { JSX } from "react";
import { reloadPage } from "../reloadPage";

// After a new version is published, a page that was open asks for a file that
// no longer exists. Only loading the page again gets the new names.
export default function ChartUnavailable(): JSX.Element {
  return (
    <div role="status">
      <p>
        <strong>No se ha podido mostrar el gráfico.</strong> Puede que haya una
        versión nueva de la web. Los datos de esta página siguen siendo válidos.
      </p>
      <button type="button" onClick={reloadPage}>
        Recargar la página
      </button>
    </div>
  );
}
