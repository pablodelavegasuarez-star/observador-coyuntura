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
import {
  crisisEpisodes,
  type Indicator,
  type Observation,
} from "../api/indicator";
import {
  PERIOD_WORDS,
  describeFlag,
  formatLevel,
  formatPeriod,
  splitUnit,
} from "../format/format";

// Names of tokens.css. The chart is always on the header.
const LINE_COLOR = "var(--color-accent)";
const TODAY_COLOR = "var(--color-today)";
const CIRCLE_COLOR = "var(--color-white)";
const BAND_COLOR = "var(--color-crisis-on-header)";
const THIN_LINE_COLOR = "var(--color-line-on-header)";
const TEXT = { fill: "var(--color-text)", fontSize: "var(--size-small)" };

const DOT_RADIUS = 6;
const LABEL_GAP = 6;

/** Room for the latest value on the right of its dot, so that neither a long
    figure like "359.294" gets out. Widths of the bold letters, in pixels and
    rounded up. */
function labelRoom(label: string): number {
  return [...label].reduce(
    (room, letter) =>
      room + (/[\d−]/.test(letter) ? 10.5 : letter === "%" ? 15 : 5),
    DOT_RADIUS + LABEL_GAP,
  );
}

/** The start of one year out of five: 2000, 2005, 2010… */
function isAxisPeriod(period: string): boolean {
  return /[05]-(01|Q1)$/.test(period);
}

interface ReadoutProps {
  readonly point: Observation | undefined;
  readonly data: Indicator;
}

function Readout({ point, data }: ReadoutProps): JSX.Element | null {
  if (point === undefined) {
    return null;
  }
  return (
    <div className="readout">
      <strong>{formatLevel(point.value, data)}</strong>
      <br />
      {formatPeriod(point.period)}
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
  readonly data: Indicator;
}

export default function HistoryChart({ data }: Props): JSX.Element {
  const series: readonly Observation[] = data.series;
  const { one } = PERIOD_WORDS[data.frequency];
  const { symbol } = splitUnit(data.unit);
  const references = new Set(
    data.comparisons.map((item) => item.point_reference_period),
  );
  // A period between two empty ones has no line to belong to: without a dot it
  // would be invisible.
  const isIsolated = (index: number): boolean =>
    (series[index - 1]?.value ?? null) === null &&
    (series[index + 1]?.value ?? null) === null;

  const { value: latest } = data.latest;
  const latestLabel = latest === null ? "" : formatLevel(latest, data);

  const drawDot = (index: number, cx?: number, cy?: number): JSX.Element => {
    const point = series[index];
    if (point === undefined || point.value === null) {
      return <g key={index} />;
    }
    // Only the last period is today's value. If it is empty, no other period
    // takes its place.
    if (index === series.length - 1) {
      return (
        <g key={index}>
          <circle
            className="latest-point"
            cx={cx}
            cy={cy}
            r={DOT_RADIUS}
            fill={TODAY_COLOR}
          />
          <text
            className="latest-value"
            x={(cx ?? 0) + DOT_RADIUS + LABEL_GAP}
            y={cy}
            dy="0.35em"
            fill={TEXT.fill}
          >
            {latestLabel}
          </text>
        </g>
      );
    }
    if (references.has(point.period)) {
      return (
        <circle
          key={index}
          className="reference-point"
          cx={cx}
          cy={cy}
          r={5}
          fill={CIRCLE_COLOR}
          stroke={LINE_COLOR}
          strokeWidth={2}
        />
      );
    }
    return isIsolated(index) ? (
      <circle key={index} cx={cx} cy={cy} r={3} fill={LINE_COLOR} />
    ) : (
      <g key={index} />
    );
  };

  return (
    <LineChart
      responsive
      style={{ width: "100%", height: "100%" }}
      data={series}
      margin={{
        top: 40,
        right: Math.max(16, labelRoom(latestLabel)),
        bottom: 0,
        left: 0,
      }}
      title={`Gráfico de líneas: ${data.name}. Con las flechas se recorre ${one} a ${one}.`}
    >
      <CartesianGrid vertical={false} stroke={THIN_LINE_COLOR} />
      {crisisEpisodes(data).map(({ label, first, last }, index) => (
        <ReferenceArea
          key={label}
          x1={first}
          x2={last}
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
        ticks={series.map(({ period }) => period).filter(isAxisPeriod)}
        // Where all the years do not fit, one out of two or three.
        interval="equidistantPreserveStart"
        tickMargin={6}
        tickFormatter={(period: string) => period.slice(0, 4)}
        tick={TEXT}
        axisLine={{ stroke: THIN_LINE_COLOR }}
        tickLine={{ stroke: THIN_LINE_COLOR }}
      />
      <YAxis
        // The big numbers are the ones without decimals: euros and homes.
        width={data.level_decimals === 0 ? 72 : 48}
        tickFormatter={(value: number) =>
          `${value.toLocaleString("es-ES").replace("-", "−")}${symbol && ` ${symbol}`}`
        }
        tick={TEXT}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        // Keep the readout on empty periods: it says "sin dato".
        filterNull={false}
        isAnimationActive={false}
        cursor={{ stroke: LINE_COLOR }}
        content={({ active, label }) =>
          active ? (
            <Readout
              data={data}
              point={series.find(({ period }) => period === label)}
            />
          ) : null
        }
      />
      <Line
        dataKey="value"
        type="linear"
        stroke={LINE_COLOR}
        strokeWidth={2}
        connectNulls={false}
        activeDot={{ fill: LINE_COLOR, stroke: CIRCLE_COLOR }}
        isAnimationActive={false}
        dot={(dot: { index: number; cx?: number; cy?: number }) =>
          drawDot(dot.index, dot.cx, dot.cy)
        }
      />
    </LineChart>
  );
}
