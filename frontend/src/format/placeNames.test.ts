import { expect, test } from "vitest";
import {
  DOT,
  NAME_HEIGHT,
  placeNames,
  type PlacedName,
  type Spot,
} from "./placeNames";

// Widths of the 11 names in Libre Franklin 600 at 14 px, rounded up.
const WIDTHS = [25, 142, 114, 163, 84, 232, 172, 205, 117, 101, 58];
const HEIGHT = 640;
const STRIP = 40;
const EDGE = 8;

/** Position and change, as they come from the API. */
type Point = readonly [position: number, change: number];

function spotsOf(points: readonly Point[], width: number): Spot[] {
  return points.map(([position, change], index) => ({
    x: 20 + ((change + 100) / 200) * (width - 40),
    y: 52 + (1 - position / 100) * (HEIGHT - 104),
    width: WIDTHS[index] ?? 0,
  }));
}

function place(points: readonly Point[], width: number): PlacedName[] {
  const spots = spotsOf(points, width);
  const placed = placeNames(spots, {
    width,
    height: HEIGHT,
    strip: STRIP,
    edge: EDGE,
  });
  const names = placed.filter((name) => name !== null);
  expect(names).toHaveLength(points.length);
  const dots = spots.map(({ x, y }) => ({
    left: x - DOT / 2,
    top: y - DOT / 2,
    right: x + DOT / 2,
    bottom: y + DOT / 2,
  }));
  const boxes = names.map(({ left, top }, index) => ({
    left,
    top,
    right: left + spots[index]!.width,
    bottom: top + NAME_HEIGHT,
  }));
  const wrong = boxes.filter(
    (box, index) =>
      // Inside, and out of the strips of the corners.
      box.left < EDGE ||
      box.right > width - EDGE ||
      box.top < STRIP ||
      box.bottom > HEIGHT - STRIP ||
      [...dots, ...boxes.slice(index + 1)].some(
        (other) =>
          box.left < other.right &&
          other.left < box.right &&
          box.top < other.bottom &&
          other.top < box.bottom,
      ),
  );
  expect(wrong).toEqual([]);
  return names;
}

// Width of the map with the page at 896 px and at 1280 px or more.
const MAPS = [704, 1088];

test.each(MAPS)(
  "alone, each name goes at the right of its dot: %i",
  (width) => {
    expect(place([[60, 0]], width)).toMatchObject([
      { left: width / 2 + 14, side: "left", line: null },
    ]);
  },
);

test.each(MAPS)("at the right edge, the name goes at the left: %i", (width) => {
  const points: Point[] = [
    [20, 0],
    [60, 100],
  ];
  expect(place(points, width)[1]).toMatchObject({
    side: "right",
    line: null,
  });
});

const CORNERS: readonly Point[] = [
  [0, -100],
  [0, 100],
  [100, -100],
  [100, 100],
];

test.each(MAPS)("the 11 in the same place, also in a corner: %i", (width) => {
  for (const point of [[50, 0], [0, 0], [100, 0], ...CORNERS] as Point[]) {
    const names = place(
      WIDTHS.map(() => point),
      width,
    );
    // Those that go far away are joined to their dot.
    expect(names.some(({ line }) => line !== null)).toBe(true);
  }
});

test.each(MAPS)("the 11 shared among the four corners: %i", (width) => {
  place(
    WIDTHS.map((_, index) => CORNERS[index % 4]!),
    width,
  );
});

test.each(MAPS)("100 cases at random, apart and very near: %i", (width) => {
  // Always the same ones: Park and Miller's generator.
  let seed = 20270102;
  const random = (): number => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const within = (value: number, low: number, high: number): number =>
    Math.max(low, Math.min(high, value));
  for (let round = 0; round < 100; round += 1) {
    const spread = [4, 20, 60, 200][round % 4]!;
    const [position, change] = [random() * 100, random() * 200 - 100];
    place(
      WIDTHS.map(() => [
        within(position + ((random() - 0.5) * spread) / 2, 0, 100),
        within(change + (random() - 0.5) * spread, -100, 100),
      ]),
      width,
    );
  }
});

test("the line of the middle does not strike a name through", () => {
  // Beside its dot, the name would be over the line.
  const [name] = place([[48, 0]], 1088);
  const middle = HEIGHT / 2;
  expect(name!.top >= middle || name!.top + NAME_HEIGHT <= middle).toBe(true);
});
