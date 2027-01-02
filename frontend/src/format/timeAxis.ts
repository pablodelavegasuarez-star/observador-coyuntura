// Places of the periods in an axis of months, the same for a monthly and a
// quarterly series. It only places them: nothing is calculated (rule P1).

function monthPlace(year: number, month: number): number {
  return year * 12 + month - 1;
}

/** Where its point goes: a quarter, in its last month. */
export function lastMonthOf(period: string): number {
  const year = Number(period.slice(0, 4));
  return period[5] === "Q"
    ? monthPlace(year, Number(period.slice(6)) * 3)
    : monthPlace(year, Number(period.slice(5)));
}

/** Where a band starts: a quarter, in its first month. */
export function firstMonthOf(period: string): number {
  return lastMonthOf(period) - (period[5] === "Q" ? 2 : 0);
}

/** January 2000, also for what starts later. */
export const AXIS_START = monthPlace(2000, 1);

/** January of one year out of five. */
export function yearTicks(end: number): number[] {
  const ticks: number[] = [];
  for (let place = AXIS_START; place <= end; place += 5 * 12) {
    ticks.push(place);
  }
  return ticks;
}

export function yearOf(place: number): string {
  return String(Math.floor(place / 12));
}
