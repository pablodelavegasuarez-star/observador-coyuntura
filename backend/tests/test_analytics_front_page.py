"""The rule of the front page: what opens, what is unusual, what is new.

Rules 4.1 and 4.2 of docs/diseno/especificacion-pantallas.md. "Case n" is the
row n of the 15 cases validated by Pablo on 2026-12-28. Cases 7, 10, 11, 12 and
13 depend on the database or on the API: they are in test_front_page_endpoint.py.
All the figures are made up.
"""

from datetime import date
from decimal import Decimal

import pytest

from observatorio.analytics.front_page import (
    PRIORITY,
    Candidate,
    ChangeKind,
    FrontPage,
    Unusual,
    choose_front_page,
)
from observatorio.api.definitions import DEFINITIONS

SHORT, YEARLY = ChangeKind.SHORT, ChangeKind.YEARLY
YESTERDAY, TODAY = date(2026, 12, 27), date(2026, 12, 28)
MAIN = [d.id for d in DEFINITIONS if d.breakdown_of is None]


def candidate(
    indicator: str,
    captured_on: date = YESTERDAY,
    short: str | None = "50",
    yearly: str | None = None,
    has_latest: bool = True,
) -> Candidate:
    return Candidate(
        indicator,
        captured_on,
        has_latest,
        None if short is None else Decimal(short),
        None if yearly is None else Decimal(yearly),
    )


def front_page(*changed: Candidate) -> FrontPage:
    """The 15 in the order of the contract, all alike except the given ones."""
    by_id = {c.indicator: c for c in changed}
    return choose_front_page([by_id.get(i, candidate(i)) for i in MAIN])


def test_priority_indicators_are_gdp_unemployment_and_inflation() -> None:
    names = {d.texts.name for d in DEFINITIONS if d.id in PRIORITY}

    assert names == {"PIB", "Tasa de paro", "Inflación"}
    assert len(PRIORITY) == 3


def test_case_1_only_gdp_is_new() -> None:
    assert front_page(candidate("gdp", TODAY)).lead == "gdp"


def test_case_2_the_newest_opens_even_if_gdp_came_yesterday() -> None:
    page = front_page(candidate("gdp", YESTERDAY), candidate("household-debt", TODAY))

    assert page.lead == "household-debt"
    assert page.latest_updates[:2] == ("household-debt", "gdp")


def test_case_3_unemployment_goes_before_a_more_unusual_indicator() -> None:
    page = front_page(
        candidate("unemployment-rate", TODAY, "55"),
        candidate("industrial-production", TODAY, "1"),
    )

    assert page.lead == "unemployment-rate"


@pytest.mark.parametrize(
    ("first", "second"),
    [
        pytest.param("gdp", "inflation", id="case-4"),
        pytest.param("home-sales", "ten-year-bond-yield", id="case-5"),
    ],
)
def test_the_most_unusual_opens(first: str, second: str) -> None:
    for rare, common in ((first, second), (second, first)):
        page = front_page(candidate(rare, TODAY, "3"), candidate(common, TODAY, "90"))
        assert page.lead == rare


def test_case_6_equally_unusual_follow_the_order_of_the_contract() -> None:
    for percentiles in (("5", "95"), ("95", "5")):
        page = front_page(
            candidate("home-sales", TODAY, percentiles[0]),
            candidate("ten-year-bond-yield", TODAY, percentiles[1]),
        )
        assert page.lead == "home-sales"
        assert page.unusual[0].indicator == "ten-year-bond-yield"


def test_case_8_a_new_period_without_data_does_not_open() -> None:
    page = front_page(
        candidate("gdp", TODAY, None, has_latest=False),
        candidate("household-debt", YESTERDAY, "1"),
    )

    assert page.lead == "unemployment-rate"
    assert "gdp" not in page.latest_updates


def test_case_14_without_percentile_it_is_not_unusual() -> None:
    page = front_page(candidate("home-sales", TODAY, None))

    # It still opens: it is the newest.
    assert page.lead == "home-sales"
    assert front_page(candidate("home-sales", short=None)).unusual
    assert "home-sales" not in {
        u.indicator for u in front_page(candidate("home-sales", short=None)).unusual
    }


def test_case_15_only_two_with_a_percentile() -> None:
    page = choose_front_page(
        [
            candidate("gdp", TODAY, None),
            candidate("household-debt", short=None, yearly="70"),
            candidate("home-sales", short=None, yearly="10"),
            candidate("ten-year-bond-yield", short=None),
        ]
    )

    assert page.unusual == (
        Unusual("home-sales", YEARLY),
        Unusual("household-debt", YEARLY),
    )


def test_without_percentile_it_is_the_last_of_its_day() -> None:
    page = front_page(
        candidate("home-sales", TODAY, None),
        candidate("ten-year-bond-yield", TODAY, "50"),
    )

    assert page.latest_updates[:2] == ("ten-year-bond-yield", "home-sales")


@pytest.mark.parametrize(
    ("short", "yearly", "decides"),
    [
        ("60", "30", YEARLY),
        ("90", "30", SHORT),
        (None, "51", YEARLY),
        ("51", None, SHORT),
        # The same distance: the short one decides, whatever the side.
        ("48.1", "48.1", SHORT),
        ("5", "95", SHORT),
        # Compared without rounding: both are shown as 48.1.
        ("48.11", "48.10", YEARLY),
    ],
)
def test_the_change_furthest_from_50_decides(
    short: str | None, yearly: str | None, decides: ChangeKind
) -> None:
    page = front_page(
        candidate("inflation", TODAY), candidate("home-sales", TODAY, short, yearly)
    )

    kinds = {u.indicator: u.change for u in page.unusual}
    assert kinds["home-sales"] is decides


def test_symmetrical_percentiles_tie_whatever_the_number_of_periods() -> None:
    """Dividing leaves a last digit that must not break the tie."""
    for others in range(1, 400):
        for below in range(others // 2 + 1):
            low = Decimal(below) * 100 / others
            high = Decimal(others - below) * 100 / others
            page = choose_front_page(
                [
                    Candidate("a", TODAY, True, high, low),
                    Candidate("b", TODAY, True, low, high),
                    Candidate("c", TODAY, True, high, low),
                ]
            )
            assert page.lead == "a"
            assert page.unusual == (Unusual("b", SHORT), Unusual("c", SHORT))


def test_three_unusual_without_the_lead_and_five_updates() -> None:
    page = front_page(
        candidate("inflation", TODAY, "0"),
        candidate("household-consumption", short="1"),
        candidate("home-sales", short="98"),
        candidate("consumer-confidence", short="3"),
        candidate("capacity-utilisation", short="4"),
    )

    assert page.lead == "inflation"
    assert [u.indicator for u in page.unusual] == [
        "household-consumption",
        "home-sales",
        "consumer-confidence",
    ]
    assert page.latest_updates == (
        "inflation",
        "gdp",
        "unemployment-rate",
        "household-consumption",
        "home-sales",
    )


def test_nothing_has_data() -> None:
    page = choose_front_page([candidate("gdp", TODAY, None, has_latest=False)])

    assert page == FrontPage(None, (), ())
