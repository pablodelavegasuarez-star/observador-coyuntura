import type { JSX } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CrisisEpisode, MonthlyValue } from "../api/unemploymentRate";
import {
  NO_DATA,
  describeFlag,
  formatMonth,
  formatNumber,
} from "../format/format";

// Names of tokens.css. The chart is always on the header.
const LINE_COLOR = "var(--color-accent)";
const TODAY_COLOR = "var(--color-today)";
const BAND_COLOR = "var(--color-crisis-on-header)";
const THIN_LINE_COLOR = "var(--color-line-on-header)";
const TEXT = { fill: "var(--color-text)", fontSize: "var(--size-small)" };

/** One January out of five: 2000, 2005, 2010… */
function isAxisMonth(period: string): boolean {
  return /[05]-01$/.test(period);
}

interface ReadoutProps {
  readonly point: MonthlyValue | undefined;
}

function Readout({ point }: ReadoutProps): JSX.Element | null {
  if (point === undefined) {
    return null;
  }
  return (
    <div className="readout">
      <strong>
        {point.value === null ? NO_DATA : `${formatNumber(point.value)} %`}
      </strong>
      <br />
      {formatMonth(point.period)}
      {point.flag !== null && (
        <>
          <br />
          {describeFlag(point.flag)}
        </>
      )}
    </div>
  );
}

interface Props {
  readonly series: readonly MonthlyValue[];
  readonly episodes: readonly CrisisEpisode[];
}

export default function UnemploymentChart({
  series,
  episodes,
}: Props): JSX.Element {
  // A month between two empty ones has no line to belong to: without a dot it
  // would be invisible.
  const isIsolated = (index: number): boolean =>
    (series[index]?.value ?? null) !== null &&
    (series[index - 1]?.value ?? null) === null &&
    (series[index + 1]?.value ?? null) === null;
  // Only the last month is today's value. If it is empty, no other month takes
  // its place.
  const isLatest = (index: number): boolean =>
    index === series.length - 1 && series[index]?.value != null;

  return (
    <LineChart
      responsive
      style={{ width: "100%", height: "100%" }}
      data={series}
      margin={{ top: 40, right: 16, bottom: 0, left: 0 }}
      title="Gráfico de líneas de la tasa de paro desde 2000. Con las flechas se recorre mes a mes."
    >
      <CartesianGrid vertical={false} stroke={THIN_LINE_COLOR} />
      {episodes.map(({ label, first_month, last_month }, index) => (
        <ReferenceArea
          key={label}
          x1={first_month}
          x2={last_month}
          fill={BAND_COLOR}
          fillOpacity={1}
          stroke={THIN_LINE_COLOR}
          strokeDasharray="3 3"
          label={{
            value: label,
            position: "top",
            // Two heights, so that neighbouring names do not collide on a phone.
            dy: index % 2 === 0 ? 0 : -16,
            ...TEXT,
          }}
        />
      ))}
      <XAxis
        dataKey="period"
        ticks={series.map(({ period }) => period).filter(isAxisMonth)}
        interval={0}
        tickMargin={6}
        tickFormatter={(period: string) => period.slice(0, 4)}
        tick={TEXT}
        axisLine={{ stroke: THIN_LINE_COLOR }}
        tickLine={{ stroke: THIN_LINE_COLOR }}
      />
      <YAxis
        width={44}
        tickFormatter={(value: number) => `${value.toLocaleString("es-ES")} %`}
        tick={TEXT}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        // Keep the readout on empty months: it says "Sin dato".
        filterNull={false}
        isAnimationActive={false}
        cursor={{ stroke: LINE_COLOR }}
        content={({ active, label }) =>
          active ? (
            <Readout point={series.find(({ period }) => period === label)} />
          ) : null
        }
      />
      <Line
        dataKey="value"
        type="linear"
        stroke={LINE_COLOR}
        strokeWidth={2}
        connectNulls={false}
        activeDot={{ fill: LINE_COLOR, stroke: "var(--color-page)" }}
        isAnimationActive={false}
        dot={({
          index,
          cx,
          cy,
        }: {
          index: number;
          cx?: number;
          cy?: number;
        }) =>
          isLatest(index) ? (
            <circle
              key={index}
              className="latest-point"
              cx={cx}
              cy={cy}
              r={6}
              fill={TODAY_COLOR}
            />
          ) : isIsolated(index) ? (
            <circle key={index} cx={cx} cy={cy} r={3} fill={LINE_COLOR} />
          ) : (
            <g key={index} />
          )
        }
      />
    </LineChart>
  );
}
