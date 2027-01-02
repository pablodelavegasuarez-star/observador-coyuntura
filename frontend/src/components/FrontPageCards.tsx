import type { JSX } from "react";
import { Link } from "wouter";
import { changeOf } from "../api/frontPage";
import type { FrontPage, Indicator } from "../api/indicator";
import { PERIOD_WORDS, keepTogether } from "../format/format";
import { pageOf, pagePath } from "../pages";
import ChangeText from "./ChangeText";
import { PeriodAndSource } from "./IndicatorCard";
import PieceStatus from "./PieceStatus";
import SmallChart from "./SmallChart";

interface UnusualProps {
  readonly item: FrontPage["unusual"][number];
  readonly data: Indicator | null | undefined;
  readonly onRetry: () => void;
}

export function UnusualIndicator({
  item,
  data,
  onRetry,
}: UnusualProps): JSX.Element | null {
  const page = pageOf(item.id);
  if (page === undefined) {
    return null;
  }
  const change = data && changeOf(data, item.change);
  return (
    <li>
      <div>
        <h3>
          <Link href={pagePath(page)}>{page.name}</Link>
        </h3>
        {data ? (
          <p className="unusual-change">
            {change && (
              <ChangeText
                change={change}
                data={data}
                span={
                  item.change === "yearly_change"
                    ? "un año"
                    : `un ${PERIOD_WORDS[data.frequency].one}`
                }
              />
            )}
          </p>
        ) : (
          <PieceStatus name={page.name} data={data} onRetry={onRetry} />
        )}
        <p className="explanation">{keepTogether(item.phrase)}</p>
        {data && <PeriodAndSource data={data} />}
      </div>
      {data && <SmallChart data={data} />}
    </li>
  );
}
