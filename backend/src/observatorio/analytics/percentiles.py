"""Historical percentile of the current value of a series (rule R11)."""

from decimal import Decimal

from observatorio.analytics.series import HISTORY_START, Series


def percentile(series: Series) -> Decimal | None:
    """Percentage of the other periods since 2000 strictly below the current one.

    It works on a level or on a series of changes. The current value is the
    one of the last period. None ("no data") if that value is empty or if no
    other period has data.
    """
    since_2000 = [o.value for o in series.observations if o.period >= HISTORY_START]
    if not since_2000:
        return None
    current = since_2000[-1]
    others = [value for value in since_2000[:-1] if value is not None]
    if current is None or not others:
        return None
    below = sum(value < current for value in others)
    return Decimal(below) * 100 / len(others)
