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

const LINE_COLOR = "#1f5fa8";
const BAND_COLOR = "#dedbd5";
const BAND_BORDER = "#8a857c";
const GRID_COLOR = "#e6e6e6";
const TEXT_COLOR = "#4d4d4d";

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

  return (
    <LineChart
      responsive
      style={{ width: "100%", height: "100%" }}
      data={series}
      margin={{ top: 40, right: 16, bottom: 0, left: 0 }}
      title="Gráfico de líneas de la tasa de paro desde 2000. Con las flechas se recorre mes a mes."
    >
      <CartesianGrid vertical={false} stroke={GRID_COLOR} />
      {episodes.map(({ label, first_month, last_month }, index) => (
        <ReferenceArea
          key={label}
          x1={first_month}
          x2={last_month}
          fill={BAND_COLOR}
          fillOpacity={0.7}
          stroke={BAND_BORDER}
          strokeDasharray="3 3"
          label={{
            value: label,
            position: "top",
            // Two heights, so that neighbouring names do not collide on a phone.
            dy: index % 2 === 0 ? 0 : -16,
            fill: TEXT_COLOR,
            fontSize: 13,
          }}
        />
      ))}
      <XAxis
        dataKey="period"
        ticks={series.map(({ period }) => period).filter(isAxisMonth)}
        interval={0}
        tickFormatter={(period: string) => period.slice(0, 4)}
        tick={{ fill: TEXT_COLOR, fontSize: 13 }}
      />
      <YAxis
        width={44}
        tickFormatter={(value: number) => `${value.toLocaleString("es-ES")} %`}
        tick={{ fill: TEXT_COLOR, fontSize: 13 }}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        // Keep the readout on empty months: it says "Sin dato".
        filterNull={false}
        isAnimationActive={false}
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
          isIsolated(index) ? (
            <circle key={index} cx={cx} cy={cy} r={3} fill={LINE_COLOR} />
          ) : (
            <g key={index} />
          )
        }
      />
    </LineChart>
  );
}
