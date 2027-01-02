import type { JSX } from "react";
import type { FrontPage, Indicator, IndicatorId } from "../api/indicator";
import { useFrontPage } from "../api/useFrontPage";
import { FRONT_NAME } from "../pages";
import BlockCards from "./BlockCards";
import DataNotes from "./DataNotes";
import FrontPageLead from "./FrontPageLead";
import { UnusualIndicator } from "./FrontPageCards";
import FrontPageQuestions from "./FrontPageQuestions";
import LatestUpdates from "./LatestUpdates";
import PageHeading from "./PageHeading";
import PageLayout from "./PageLayout";
import PieceStatus from "./PieceStatus";

/** Up to three, in the order of the API; while they load, three gaps. */
function Unusual({
  frontPage,
  answers,
  onRetry,
  onRetryFrontPage,
}: {
  readonly frontPage: FrontPage | null | undefined;
  readonly answers: Partial<Record<IndicatorId, Indicator | null>>;
  readonly onRetry: (id: IndicatorId) => void;
  readonly onRetryFrontPage: () => void;
}): JSX.Element {
  return (
    <section aria-labelledby="unusual-title">
      <h2 id="unusual-title">Lo que se sale de lo normal</h2>
      <p className="note">
        Los cambios menos habituales en su propia historia. No significa que
        sean buenos ni malos.
      </p>
      {frontPage ? (
        frontPage.unusual.length === 0 ? (
          <p>Sin dato.</p>
        ) : (
          <ul className="unusual">
            {frontPage.unusual.map((item) => (
              <UnusualIndicator
                key={item.id}
                item={item}
                data={answers[item.id]}
                onRetry={() => {
                  onRetry(item.id);
                }}
              />
            ))}
          </ul>
        )
      ) : (
        <div className={frontPage === undefined ? "unusual-place" : undefined}>
          <PieceStatus
            name="lo que se sale de lo normal"
            data={frontPage}
            onRetry={onRetryFrontPage}
          />
        </div>
      )}
    </section>
  );
}

/** The front page: which indicators, in which order and with which texts, the
    API decides (rule P12). */
export default function FrontPageScreen(): JSX.Element {
  const { frontPage, answers, outdated, retry, retryFrontPage } =
    useFrontPage();
  return (
    <div className="front with-cards bands">
      <PageLayout
        header={
          <>
            <PageHeading isHidden>{FRONT_NAME}</PageHeading>
            <FrontPageLead
              frontPage={frontPage}
              answers={answers}
              onRetry={retry}
              onRetryFrontPage={retryFrontPage}
            />
          </>
        }
        tinted={<BlockCards answers={answers} onRetry={retry} />}
        context={<DataNotes />}
      >
        <FrontPageQuestions
          frontPage={frontPage}
          answers={answers}
          outdated={outdated}
          onRetry={retry}
          onRetryFrontPage={retryFrontPage}
        />
        <div className="pair">
          <Unusual
            frontPage={frontPage}
            answers={answers}
            onRetry={retry}
            onRetryFrontPage={retryFrontPage}
          />
          <LatestUpdates frontPage={frontPage} onRetry={retryFrontPage} />
        </div>
      </PageLayout>
    </div>
  );
}
