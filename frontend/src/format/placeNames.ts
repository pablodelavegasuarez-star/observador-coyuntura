// Where each name of the map goes, next to its dot. Everything is in pixels
// from the top left corner of the map.

export const DOT = 16;
export const NAME_HEIGHT = 24;

/** Free space at the sides of a dot, and between a dot and its name. Above and
    below, the line of the name has its own. */
const CLEARANCE = 2;
const GAP = 6;
/** Steps in which a name moves away from its dot. */
const STEP = 4;
/** From here on, a thin line joins the name to its dot. */
const FAR = 12;

// What makes a place worse, in pixels of distance.
const COST = {
  left: 2,
  over: 6,
  struck: 16,
  doubtful: 24,
  crossing: 60,
} as const;

export interface Spot {
  /** Centre of the dot. */
  readonly x: number;
  readonly y: number;
  /** Width of the name. */
  readonly width: number;
}

export interface Frame {
  readonly width: number;
  readonly height: number;
  /** Strips of the corners, above and below, where no name goes. */
  readonly strip: number;
  /** Nearest to the sides that a name gets. */
  readonly edge: number;
}

interface Line {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface PlacedName {
  readonly left: number;
  readonly top: number;
  /** The side of the name that is nearest to its dot. */
  readonly side: "left" | "right";
  /** From the dot to the name; null if they are together. */
  readonly line: Line | null;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Candidate extends PlacedName {
  readonly box: Box;
  readonly cost: number;
}

function touch(one: Box, other: Box): boolean {
  return (
    one.left < other.right &&
    other.left < one.right &&
    one.top < other.bottom &&
    other.top < one.bottom
  );
}

function limit(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function dotBox({ x, y }: Spot): Box {
  const half = DOT / 2;
  return {
    left: x - half - CLEARANCE,
    top: y - half,
    right: x + half + CLEARANCE,
    bottom: y + half,
  };
}

/** From the edge of the dot to the nearest point of the name. */
function gapTo({ x, y }: Spot, box: Box): number {
  const [nearX, nearY] = nearest(x, y, box);
  return Math.hypot(nearX - x, nearY - y) - DOT / 2;
}

function nearest(x: number, y: number, box: Box): [number, number] {
  return [limit(x, box.left, box.right), limit(y, box.top, box.bottom)];
}

function crosses(line: Line, box: Box): boolean {
  // Liang-Barsky: the part of the line that is inside the box.
  const [dx, dy] = [line.x2 - line.x1, line.y2 - line.y1];
  let [from, to] = [0, 1];
  for (const [step, room] of [
    [-dx, line.x1 - box.left],
    [dx, box.right - line.x1],
    [-dy, line.y1 - box.top],
    [dy, box.bottom - line.y1],
  ] as const) {
    if (step === 0) {
      if (room < 0) {
        return false;
      }
    } else if (step < 0) {
      from = Math.max(from, room / step);
    } else {
      to = Math.min(to, room / step);
    }
  }
  return from < to;
}

function candidatesOf(spot: Spot, frame: Frame): Candidate[] {
  const { x, y, width } = spot;
  const away = DOT / 2 + GAP;
  const columns = [
    { left: x + away, side: "left", cost: 0 },
    { left: x - away - width, side: "right", cost: COST.left },
    { left: x - width / 2, side: "left", cost: COST.over },
    { left: frame.edge, side: "left", cost: COST.over },
    {
      left: frame.width - frame.edge - width,
      side: "right",
      cost: COST.over,
    },
  ] as const;
  const lowest = frame.height - frame.strip - NAME_HEIGHT;
  const middle = frame.height / 2;
  // Beside its dot, and just below and above the line of the middle.
  const tops = [y - NAME_HEIGHT / 2, middle, middle - NAME_HEIGHT];
  for (let shift = STEP; shift < frame.height; shift += STEP) {
    tops.push(y - NAME_HEIGHT / 2 - shift, y - NAME_HEIGHT / 2 + shift);
  }
  return tops
    .filter((top) => top >= frame.strip && top <= lowest)
    .flatMap((top) =>
      columns.map((column) => {
        const left = limit(
          column.left,
          frame.edge,
          frame.width - frame.edge - width,
        );
        const box = {
          left,
          top,
          right: left + width,
          bottom: top + NAME_HEIGHT,
        };
        const gap = gapTo(spot, box);
        const [x2, y2] = nearest(x, y, box);
        return {
          left,
          top,
          side: column.side,
          line: gap > FAR ? { x1: x, y1: y, x2, y2 } : null,
          box,
          // The line of the middle would look like a strikethrough.
          cost:
            Math.max(gap, GAP) +
            // Pushed by the edge, it is no longer beside its dot.
            (left === column.left ? column.cost : COST.over) +
            (box.top < middle && box.bottom > middle ? COST.struck : 0),
        };
      }),
    )
    .sort((one, other) => one.cost - other.cost);
}

interface Attempt {
  readonly names: ReadonlyMap<number, Candidate>;
  readonly cost: number;
}

/** One after another, each name takes the best place of those left. */
function attempt(
  spots: readonly Spot[],
  options: readonly (readonly Candidate[])[],
  order: readonly number[],
): Attempt {
  const dots = spots.map(dotBox);
  const names = new Map<number, Candidate>();
  let total = 0;
  for (const index of order) {
    const spot = spots[index];
    const others = [...names.values()];
    let best: Candidate | undefined;
    let bestCost = Infinity;
    for (const option of options[index] ?? []) {
      // They go from the best to the worst.
      if (option.cost >= bestCost || spot === undefined) {
        break;
      }
      const { box, line } = option;
      if (others.some((other) => touch(box, other.box))) {
        continue;
      }
      const own = gapTo(spot, box);
      // It could be taken for the name of another dot.
      const isDoubtful =
        line === null &&
        spots.some((other, at) => at !== index && gapTo(other, box) < own);
      const crossings =
        others.filter(
          (other) =>
            (other.line !== null && crosses(other.line, box)) ||
            (line !== null && crosses(line, other.box)),
        ).length +
        dots.filter(
          (dot, at) => at !== index && line !== null && crosses(line, dot),
        ).length;
      const cost =
        option.cost +
        (isDoubtful ? COST.doubtful : 0) +
        crossings * COST.crossing;
      if (cost < bestCost) {
        best = option;
        bestCost = cost;
      }
    }
    if (best !== undefined) {
      names.set(index, best);
    }
    total += bestCost;
  }
  return { names, cost: total };
}

/**
 * A place for each name, in the same order: it never touches another name, a
 * dot, a corner or the edge. Each one goes as near to its dot as it can. It
 * tries several orders and keeps the one with the names nearest to their dots.
 * Null if there is no room, which does not happen with 11 names in the widths
 * and the height of the map (placeNames.test.ts).
 */
export function placeNames(
  spots: readonly Spot[],
  frame: Frame,
): readonly (PlacedName | null)[] {
  const dots = spots.map(dotBox);
  const options = spots.map((spot) =>
    candidatesOf(spot, frame).filter(
      ({ box }) => !dots.some((dot) => touch(box, dot)),
    ),
  );
  const given = spots.map((_, index) => index);
  const by = (value: (spot: Spot) => number): number[] =>
    [...given].sort((a, b) => {
      const [one, other] = [spots[a], spots[b]];
      return one && other ? value(one) - value(other) : 0;
    });
  const orders = [
    given,
    by(({ x }) => x),
    by(({ x }) => -x),
    by(({ y }) => y),
    by(({ y }) => -y),
    by(({ width }) => -width),
  ];
  const best = orders
    .map((order) => attempt(spots, options, order))
    .reduce((one, other) => (other.cost < one.cost ? other : one));
  return given.map((index) => {
    const name = best.names.get(index);
    return name === undefined
      ? null
      : { left: name.left, top: name.top, side: name.side, line: name.line };
  });
}
