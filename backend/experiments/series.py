"""Input series of the experiment: the real unemployment rate and a synthetic one."""

import random
from dataclasses import dataclass
from decimal import Decimal
from pathlib import Path

from observatorio.ingestion.catalogue import EurostatEntry, load_catalogue
from observatorio.ingestion.eurostat import parse_response

FIXTURE = (
    Path(__file__).resolve().parents[1]
    / "tests"
    / "fixtures"
    / "eurostat"
    / "une_rt_m_TOTAL_T_full.json"
)
SEED = 20261223


@dataclass(frozen=True)
class MonthlySeries:
    """Months as integers (see month_number) and their values, in order."""

    months: list[int]
    values: list[Decimal]


def month_number(year: int, month: int) -> int:
    """Consecutive number of a month.

    A million months are 83,333 years and datetime.date stops at year 9999, so
    the experiment counts months with an integer instead of using dates.
    """
    return year * 12 + month - 1


def unemployment_series() -> MonthlySeries:
    """The saved Eurostat response, read with the product's own parser."""
    parsed = parse_response(FIXTURE.read_bytes(), _headline_entry())
    months: list[int] = []
    values: list[Decimal] = []
    for observation in parsed.observations:
        if observation.value is None:
            raise ValueError(f"{observation.period} has no value.")
        months.append(month_number(observation.period.year, observation.period.month))
        values.append(observation.value)
    return MonthlySeries(months=months, values=values)


def synthetic_series(rows: int) -> MonthlySeries:
    """Fictitious rates from 5.0 to 30.0 with one decimal, as Eurostat publishes.

    The values are independent of each other: they imitate the format of the
    real series, not its behaviour over time.
    """
    generator = random.Random(SEED)
    return MonthlySeries(
        months=list(range(rows)),
        values=[Decimal(generator.randint(50, 300)).scaleb(-1) for _ in range(rows)],
    )


def _headline_entry() -> EurostatEntry:
    for entry in load_catalogue():
        if isinstance(entry, EurostatEntry) and entry.dataset == "une_rt_m":
            dimensions = dict(entry.dimensions)
            if dimensions["age"] == "TOTAL" and dimensions["sex"] == "T":
                return entry
    raise LookupError("The catalogue has no headline unemployment series.")
