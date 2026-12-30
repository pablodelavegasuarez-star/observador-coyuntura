import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { quarterlyExample } from "../test/examples";
import LatestData from "./LatestData";

const LABEL = "Frente al trimestre anterior";

// The flag of the level and the one of the change are always different.
test.each([
  { calculated: false, level: null, own: "p", marked: true },
  { calculated: false, level: "p", own: null, marked: false },
  { calculated: true, level: "p", own: null, marked: true },
  { calculated: true, level: null, own: "p", marked: false },
])(
  "calculated: $calculated, flag of the level: $level, own flag: $own -> (p): $marked",
  ({ calculated, level, own, marked }) => {
    render(
      <LatestData
        data={{
          ...quarterlyExample,
          latest: { ...quarterlyExample.latest, flag: level },
          quarterly_change: {
            ...quarterlyExample.quarterly_change!,
            calculated,
            flag: own,
          },
        }}
      />,
    );
    const change = screen.getByText(LABEL).nextElementSibling;
    expect(change?.textContent).toContain("−0,9 %");
    expect(change?.textContent.includes("(p)")).toBe(marked);
    // The mark of the big figure only depends on the level.
    const figure = document.querySelector(".latest");
    expect(figure?.textContent.includes("(p)")).toBe(level === "p");
  },
);

test("the place in the history is one sentence, without bold in its figure", () => {
  render(<LatestData data={quarterlyExample} />);
  const place = document.querySelector(".latest-place");
  expect(place?.textContent).toMatch(/^Ha sido más bajo en el [\d,]+ % de los/);
  expect(place?.classList).toContain("explanation");
  expect(place?.querySelector("strong")).toBeNull();
});
