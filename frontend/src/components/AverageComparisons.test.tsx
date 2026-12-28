import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import {
  monthlyExample,
  noDataExample,
  quarterlyExample,
} from "../test/examples";
import AverageComparisons from "./AverageComparisons";

test("the text of a monthly indicator speaks of 12 months", () => {
  render(<AverageComparisons data={monthlyExample} />);
  expect(document.body.textContent).toContain(
    "un solo mes con otro. Aquí, la media de los últimos 12 meses con la de los 12 meses hasta",
  );
});

test("the text of a quarterly indicator speaks of 4 quarters", () => {
  render(<AverageComparisons data={quarterlyExample} />);
  const text = document.body.textContent;
  expect(text).toContain(
    "un solo trimestre con otro. Aquí, la media de los últimos 4 trimestres con la de los 4 trimestres hasta",
  );
  expect(text).not.toMatch(/\bmes(es)?\b/);
  expect(text).toContain("Crisis de 202016,6 % más*");
});

test("says «Sin dato» if an average is missing", () => {
  render(<AverageComparisons data={noDataExample} />);
  expect(document.body.textContent).toContain("Crisis de 2008Sin dato");
});

test("is folded only on a phone", () => {
  const { rerender } = render(<AverageComparisons data={monthlyExample} />);
  expect(document.querySelector("details")).toBeNull();
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  rerender(<AverageComparisons data={{ ...monthlyExample }} />);
  const title = screen.getByRole("heading", {
    name: "¿Y si comparamos medias?",
  });
  expect(title.closest("summary")).not.toBeNull();
  expect(title.closest("details")?.open).toBe(false);
});
