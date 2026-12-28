import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { homeSalesExample } from "../test/examples";
import SmallChart from "./SmallChart";

/** Distance of the dot of today from the top, with a history from 0 to 10. */
function topOfToday(value: number): string | undefined {
  const { container } = render(
    <SmallChart
      data={{
        ...homeSalesExample,
        history_minimum: 0,
        history_maximum: 10,
        latest: { ...homeSalesExample.latest, value },
      }}
    />,
  );
  return container.querySelector<HTMLElement>(".today-dot")?.style.top;
}

test.each([
  ["the minimum, at the bottom", 0, "100%"],
  ["the maximum, at the top", 10, "0%"],
  ["a quarter of the way up", 2.5, "75%"],
  ["the middle", 5, "50%"],
])("the dot of today is at %s", (_name, value, top) => {
  expect(topOfToday(value)).toBe(top);
});
