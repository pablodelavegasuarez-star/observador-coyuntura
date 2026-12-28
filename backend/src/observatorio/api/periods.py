"""Periods as the API writes and reads them: "2008-07" and "2008-Q3"."""

import re
from datetime import date

from observatorio.analytics.series import Frequency

# [0-9] and not \d, which also accepts the digits of other alphabets.
_FORMATS = {
    Frequency.MONTHLY: re.compile(r"([0-9]{4})-(0[1-9]|1[0-2])"),
    Frequency.QUARTERLY: re.compile(r"([0-9]{4})-Q([1-4])"),
}


def period_text(period: date, frequency: Frequency) -> str:
    """The name of the period that starts on that day."""
    if frequency is Frequency.MONTHLY:
        return f"{period:%Y-%m}"
    return f"{period.year}-Q{(period.month + 2) // 3}"


def parse_period(text: str, frequency: Frequency) -> date | None:
    """First day of the period; None if it is not one of that frequency."""
    match = _FORMATS[frequency].fullmatch(text)
    # Python has no year 0.
    if match is None or match[1] == "0000":
        return None
    return date(int(match[1]), (int(match[2]) - 1) * frequency.months + 1, 1)
