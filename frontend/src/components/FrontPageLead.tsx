import type { JSX } from "react";
import { Link } from "wouter";
import { changeOf, type ChangeField } from "../api/frontPage";
import type { FrontPage, Indicator, IndicatorId } from "../api/indicator";
import { NO_DATA, formatPeriod, keepTogether } from "../format/format";
import { pageOf, pagePath } from "../pages";
import BigChart from "./BigChart";
import ChangeValue from "./ChangeValue";
import DifferenceText from "./DifferenceText";
import Loading from "./Loading";
import PieceStatus from "./PieceStatus";

const TERMS: Record<ChangeField, string> = {
  monthly_change: "frente al mes anterior",
  quarterly_change: "frente al trimestre anterior",
  yearly_change: "frente a hace un año",
};

function Comparisons({ data }: { readonly data: Indicator }): JSX.Element {
  return (
    <ul className="lead-comparisons">
      {data.comparisons.map(({ label, point }) => (
        <li key={label}>
          {point.difference === null ? (
            `Frente a justo antes de la crisis de ${label}: ${NO_DATA}`
          ) : (
            <>
              <strong>
                <DifferenceText
                  result={point}
                  decimals={data.change_decimals}
                />
              </strong>{" "}
              que justo antes de la crisis de{" "}
              <span className="unbroken">{label}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  readonly frontPage: FrontPage | null | undefined;
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  readonly onRetry: (id: IndicatorId) => void;
  readonly onRetryFrontPage: () => void;
}

/** The indicator that opens the front page: its headline from one answer of
    the API, its figures and its chart from another. */
export default function FrontPageLead({
  frontPage,
  answers,
  onRetry,
  onRetryFrontPage,
}: Props): JSX.Element {
  const lead = frontPage?.lead;
  const page = lead && pageOf(lead.id);
  if (!lead || !page) {
    return (
      // Without a headline there is nothing to keep the place for.
      <div className={frontPage === undefined ? "lead" : undefined}>
        {frontPage === undefined && <Loading />}
        {frontPage === null && (
          <>
            <p role="alert">
              <strong>No hemos podido obtener el titular.</strong> El resto de
              la portada no depende de él.
            </p>
            <button type="button" onClick={onRetryFrontPage}>
              Reintentar<span className="visually-hidden">: el titular</span>
            </button>
          </>
        )}
        {frontPage && <p>Titular: {NO_DATA}.</p>}
      </div>
    );
  }
  const data = answers[lead.id];
  const change = data ? changeOf(data, lead.change) : null;
  return (
    <section className="lead" aria-labelledby="lead-title">
      <div className="lead-texts">
        <p className="lead-period">
          {data && (
            <>
              <span className="today-dot" aria-hidden="true" />
              Último dato: {formatPeriod(data.latest.period)},{" "}
              {data.source.name}
            </>
          )}
        </p>
        <h2 id="lead-title">
          <Link href={pagePath(page)}>{keepTogether(lead.headline)}</Link>
        </h2>
        {data ? (
          <>
            <p className="lead-change">
              <ChangeValue change={change} data={data} /> {TERMS[lead.change]}
            </p>
            <Comparisons data={data} />
          </>
        ) : (
          <PieceStatus
            name={page.name}
            data={data}
            onRetry={() => {
              onRetry(lead.id);
            }}
          />
        )}
        <p className="visually-hidden" role="status">
          {data && lead.headline}
        </p>
      </div>
      <div className="lead-chart">
        {data && (
          <div>
            <BigChart data={data} />
          </div>
        )}
      </div>
    </section>
  );
}
