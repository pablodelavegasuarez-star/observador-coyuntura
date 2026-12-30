"""Crisis episodes (spec section 6) and comparisons with before each (section 7).

Dates by the Spanish Business Cycle Dating Committee of the Asociación
Española de Economía, with the NBER convention: the recession goes from the
quarter after the peak to the trough, both included. Source:
https://www.asesec.org/CFCweb/index.php/archivo-historico-del-ciclo-economico-espanol/
"""

from dataclasses import dataclass
from datetime import date
from decimal import Decimal

from observatorio.analytics.changes import ChangeUnit, change
from observatorio.analytics.series import Frequency, Series, shift_months


@dataclass(frozen=True)
class Episode:
    """One crisis; peak and trough are the first day of their quarters."""

    label: str
    peak: date
    trough: date

    def recession_periods(self, frequency: Frequency) -> tuple[date, ...]:
        """Every month or quarter marked as recession."""
        return _periods_until(
            _last_period(self.trough, frequency),
            _months_between(self.peak, self.trough) // frequency.months,
            frequency,
        )

    def reference_periods(self, frequency: Frequency) -> tuple[date, ...]:
        """The 12 months or 4 quarters that end with the peak quarter."""
        return _year_until(self.reference_point(frequency), frequency)

    def reference_point(self, frequency: Frequency) -> date:
        """The last month of the peak quarter, or the peak quarter itself."""
        return _last_period(self.peak, frequency)


EPISODES = (
    Episode("2008", peak=date(2008, 4, 1), trough=date(2009, 10, 1)),
    Episode("2012", peak=date(2010, 10, 1), trough=date(2013, 4, 1)),
    Episode("2020", peak=date(2019, 10, 1), trough=date(2020, 4, 1)),
)


@dataclass(frozen=True)
class Comparison:
    """Before the crisis against now; None means "no data"."""

    reference: Decimal | None
    current: Decimal | None
    # From reference to current, in the unit asked for (rule R4).
    difference: Decimal | None


def compare_averages(series: Series, episode: Episode, unit: ChangeUnit) -> Comparison:
    """Average of the year up to the peak against the average of the last year."""
    reference = year_average(series, episode.reference_point(series.frequency))
    current = None
    if series.observations:
        current = year_average(series, series.observations[-1].period)
    return Comparison(reference, current, change(current, reference, unit))


def compare_points(series: Series, episode: Episode, unit: ChangeUnit) -> Comparison:
    """Value at the end of the peak quarter against the last value."""
    reference = series.value_at(episode.reference_point(series.frequency))
    current = series.observations[-1].value if series.observations else None
    return Comparison(reference, current, change(current, reference, unit))


def year_average(series: Series, last: date) -> Decimal | None:
    """Mean of the 12 months or 4 quarters that end with that period.

    None if any of them is missing or empty.
    """
    periods = _year_until(last, series.frequency)
    values = [
        value for period in periods if (value := series.value_at(period)) is not None
    ]
    if len(values) != len(periods):
        return None
    return sum(values, Decimal(0)) / len(values)


def _last_period(quarter: date, frequency: Frequency) -> date:
    """The last month of the quarter, or the quarter itself."""
    return shift_months(quarter, 3 - frequency.months)


def _year_until(last: date, frequency: Frequency) -> tuple[date, ...]:
    return _periods_until(last, 12 // frequency.months, frequency)


def _periods_until(last: date, count: int, frequency: Frequency) -> tuple[date, ...]:
    """That many consecutive periods, the last one included."""
    return tuple(
        shift_months(last, -i * frequency.months) for i in reversed(range(count))
    )


def _months_between(start: date, end: date) -> int:
    return (end.year - start.year) * 12 + end.month - start.month
