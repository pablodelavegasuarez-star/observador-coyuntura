"""What the front page highlights: what opens, what is unusual, what is new.

Rules 4.1 and 4.2 of docs/diseno/especificacion-pantallas.md. Only the choice
is here: the sentences are written elsewhere, so they can change without
touching the rule (P12).
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from enum import Enum
from typing import Final

# They go first among the indicators updated on the same day (rule 4.1).
PRIORITY: Final = frozenset({"gdp", "unemployment-rate", "inflation"})
MAX_UNUSUAL: Final = 3
MAX_UPDATES: Final = 5

_MIDDLE = Decimal(50)
# A percentile is a division, so 1/3 and 2/3 could differ from 50 by a
# different last digit (the 28th). This removes only that noise: with a few
# hundred periods, two different percentiles differ much earlier.
_NOISE = Decimal(1).scaleb(-20)


class ChangeKind(Enum):
    """Against the period before, or against the same one a year before."""

    SHORT = "short"
    YEARLY = "yearly"


@dataclass(frozen=True)
class Candidate:
    """What the rule needs to know about one indicator."""

    indicator: str
    # Day of the first capture of the last period of the level.
    captured_on: date
    # False if that last period is empty.
    has_latest: bool
    # Of the changes of the last period, not rounded; None is "no data".
    short_percentile: Decimal | None
    yearly_percentile: Decimal | None


@dataclass(frozen=True)
class Unusual:
    """An unusual indicator and the change that makes it so."""

    indicator: str
    change: ChangeKind


@dataclass(frozen=True)
class FrontPage:
    """The indicators of each section, already in order."""

    lead: str | None
    unusual: tuple[Unusual, ...]
    latest_updates: tuple[str, ...]


def choose_front_page(candidates: Sequence[Candidate]) -> FrontPage:
    """Apply the rules; the candidates come in the order of the contract.

    Python keeps the order of equal elements when it sorts, so that order is
    the last tie-breaker of both lists.
    """
    updates = sorted((c for c in candidates if c.has_latest), key=_newest_first)
    lead = updates[0].indicator if updates else None
    ranked = [
        (distance, Unusual(c.indicator, kind))
        for c in candidates
        if c.indicator != lead and (found := _rarity(c)) is not None
        for distance, kind in [found]
    ]
    ranked.sort(key=lambda item: -item[0])
    return FrontPage(
        lead,
        tuple(unusual for _, unusual in ranked[:MAX_UNUSUAL]),
        tuple(c.indicator for c in updates[:MAX_UPDATES]),
    )


def _newest_first(candidate: Candidate) -> tuple[int, bool, Decimal]:
    """Sorting key: newest day, then the priority ones, then the most unusual."""
    rarity = _rarity(candidate)
    # Without a percentile, after every other one: a distance is never negative.
    distance = Decimal(-1) if rarity is None else rarity[0]
    return (
        -candidate.captured_on.toordinal(),
        candidate.indicator not in PRIORITY,
        -distance,
    )


def _rarity(candidate: Candidate) -> tuple[Decimal, ChangeKind] | None:
    """Distance from 50 of the change that decides; the short one if they tie."""
    distances = [
        (abs(percentile - _MIDDLE).quantize(_NOISE), kind)
        for percentile, kind in (
            (candidate.short_percentile, ChangeKind.SHORT),
            (candidate.yearly_percentile, ChangeKind.YEARLY),
        )
        if percentile is not None
    ]
    # max keeps the first of the equal ones.
    return max(distances, key=lambda item: item[0]) if distances else None
