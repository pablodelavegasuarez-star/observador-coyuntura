import type { JSX } from "react";
import { hasGrades } from "../api/radiography";
import { useSituation } from "../api/useSituation";
import { asLongAs } from "../format/asLongAs";
import { keepTogether } from "../format/format";
import {
  LONGEST_RADIOGRAPHY_SUMMARY,
  radiographySummary,
} from "../format/radiographyTexts";
import { RADIOGRAPHY_NAME } from "../pages";
import { GoodOrBadGuide, NotJudgedGuide, PeriodsGuide } from "./GuideParts";
import Loading from "./Loading";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";
import RadiographyRows from "./RadiographyRows";
import Unavailable from "./Unavailable";

/** One row per indicator and one colour per quarter since 2000. The API decides
    the grades (rule P1). */
export default function RadiographyScreen(): JSX.Element {
  const { data: answer, retry } = useSituation();
  const data = answer && !hasGrades(answer) ? null : answer;
  return (
    <div className="situation radiography bands">
      <PageLayout
        header={
          <>
            <PageHeading tabTitle={RADIOGRAPHY_NAME}>
              Las crisis se ven de un vistazo
            </PageHeading>
            <div
              className="as-long-as situation-summary"
              style={asLongAs(LONGEST_RADIOGRAPHY_SUMMARY)}
            >
              {data === undefined && <Loading />}
              {data === null && <Unavailable onRetry={retry} />}
              {/* Always there, so that a screen reader hears that it changes. */}
              <p role="status">
                {data && keepTogether(radiographySummary(data))}
              </p>
            </div>
          </>
        }
        context={
          data && (
            <section className="situation-guide" aria-labelledby="guide-title">
              <h2 id="guide-title">Cómo se lee</h2>
              <GoodOrBadGuide />
              <NotJudgedGuide data={data} />
              <p>
                Hoy es el último dato de cada indicador, que puede ser posterior
                al último trimestre de la fila.
              </p>
              <p>
                Datos de Eurostat y del Banco de España. Los grados los
                calculamos nosotros.
              </p>
              <PeriodsGuide data={data} standings={data.today.indicators} />
            </section>
          )
        }
      >
        {data !== null && (
          <section className="radiography-body">
            {data && <RadiographyRows data={data} />}
          </section>
        )}
      </PageLayout>
    </div>
  );
}
