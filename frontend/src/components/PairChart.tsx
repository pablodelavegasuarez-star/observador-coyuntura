import type { JSX } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { crisisEpisodes } from "../api/indicator";
import type { MainSeries, Point } from "../api/mainSeries";
import { PERIOD_WORDS, splitUnit } from "../format/format";
import {
  describeLatest,
  formatMainPeriod,
  formatMainValue,
  isLatestProvisional,
} from "../format/mainSeries";
import {
  AXIS_START,
  firstMonthOf,
  lastMonthOf,
  yearOf,
  yearTicks,
} from "../format/timeAxis";
import { CalculatedMark, ProvisionalMark } from "./Marks";

// Names of tokens.css. These charts are always on the page.
const LINE_COLOR = "var(--color-accent)";
const TODAY_COLOR = "var(--color-today)";
const CIRCLE_COLOR = "var(--color-white)";
const BAND_COLOR = "var(--color-crisis)";
const THIN_LINE_COLOR = "var(--color-line)";
const ZERO_COLOR = "var(--color-text-secondary)";
const TEXT = { fill: "var(--color-text)", fontSize: "var(--size-small)" };

// The same room in every chart, whatever its figures: that is what keeps each
// year and each crisis of the two in the same vertical.
const MARGIN = { top: 40, right: 16, bottom: 0, left: 0 };
const SCALE_WIDTH = 60;

interface Props {
  readonly data: MainSeries;
  /** The last month of the axis, which is the same in the two charts. */
  readonly end: number;
}

function Readout({
  point,
  data,
}: {
  readonly point: Point | undefined;
  readonly data: MainSeries;
}): JSX.Element | null {
  if (point === undefined) {
    return null;
  }
  return (
    <div className="readout">
      <strong>{formatMainValue(point.value, data)}</strong>
      {point.value !== null && data.calculated && <CalculatedMark />}
      {point.period === data.latest.period && isLatestProvisional(data) && (
        <ProvisionalMark />
      )}
      <br />
      {formatMainPeriod(point.period, data)}
    </div>
  );
}

/** One of the two charts of "Cara a cara", with its own vertical scale. */
export default function PairChart({ data, end }: Props): JSX.Element {
  const series: readonly Point[] = data.series;
  const points = series.map(({ period, value }) => ({
    place: lastMonthOf(period),
    value,
  }));
  const { one } = PERIOD_WORDS[data.frequency];
  const { symbol } = splitUnit(data.unit);
  const crossesZero =
    points.some(({ value }) => value !== null && value < 0) &&
    points.some(({ value }) => value !== null && value > 0);
  // A period between two empty ones has no line to belong to: without a dot it
  // would be invisible.
  const isIsolated = (index: number): boolean =>
    (points[index - 1]?.value ?? null) === null &&
    (points[index + 1]?.value ?? null) === null;

  const drawDot = (index: number, cx?: number, cy?: number): JSX.Element => {
    if ((points[index]?.value ?? null) === null) {
      return <g key={index} />;
    }
    // Only the last period is the latest value. If it is empty, no other period
    // takes its place.
    if (index === points.length - 1) {
      return (
        <circle
          key={index}
          className="latest-point"
          cx={cx}
          cy={cy}
          r={6}
          fill={TODAY_COLOR}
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
      data={points}
      margin={MARGIN}
      title={`Gráfico de líneas: ${data.name}. ${data.measure_text}. Último dato: ${describeLatest(data)}. Con las flechas se recorre ${one} a ${one}.`}
    >
      <CartesianGrid vertical={false} stroke={THIN_LINE_COLOR} />
      {crisisEpisodes(data).map(({ label, first, last }, index) => (
        <ReferenceArea
          key={label}
          x1={firstMonthOf(first)}
          x2={lastMonthOf(last)}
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
      {crossesZero && (
        <ReferenceLine className="zero-line" y={0} stroke={ZERO_COLOR} />
      )}
      <XAxis
        dataKey="place"
        type="number"
        domain={[AXIS_START, end]}
        ticks={yearTicks(end)}
        // Where all the years do not fit, one out of two or three.
        interval="equidistantPreserveStart"
        tickMargin={6}
        tickFormatter={yearOf}
        tick={TEXT}
        axisLine={{ stroke: THIN_LINE_COLOR }}
        tickLine={{ stroke: THIN_LINE_COLOR }}
      />
      <YAxis
        width={SCALE_WIDTH}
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
              point={series.find(({ period }) => lastMonthOf(period) === label)}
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
