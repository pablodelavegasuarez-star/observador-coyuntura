// Units of the drawing, not of the screen: it stretches to fill its place.
export const WIDTH = 100;
export const HEIGHT = 40;

/** Lines of the history. An empty period cuts the line; one on its own, between
    two empty ones, is seen as a dot thanks to the round ends of the line. */
export function linesOf(
  values: readonly (number | null)[],
  minimum: number,
  maximum: number,
): string {
  let isDrawing = false;
  return values
    .map((value, index) => {
      if (value === null) {
        isDrawing = false;
        return "";
      }
      const step = isDrawing ? "L" : "M";
      isDrawing = true;
      const x = placeOf(index, 0, values.length - 1) * WIDTH;
      const y = (1 - placeOf(value, minimum, maximum)) * HEIGHT;
      return `${step}${x.toFixed(2)} ${y.toFixed(2)}${step === "M" ? "h0" : ""}`;
    })
    .join("");
}

/** From 0 to 1. Scaling a drawing is not calculating (rule P1). */
export function placeOf(
  value: number,
  minimum: number,
  maximum: number,
): number {
  return maximum === minimum ? 0.5 : (value - minimum) / (maximum - minimum);
}
