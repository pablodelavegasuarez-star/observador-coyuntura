"""Response models of GET /front-page.

Contract: docs/api/contrato-indicadores.md. It says which indicators are shown
and with which texts; their data is asked for at GET /indicators/{id}.
"""

from datetime import date
from typing import Annotated, Literal

from pydantic import Field

from observatorio.api.indicator_models import ContractModel, IndicatorId

# The field of GET /indicators/{id} that has the change.
ChangeField = Literal["monthly_change", "quarterly_change", "yearly_change"]


class Lead(ContractModel):
    """The indicator that opens the front page (4.1)."""

    id: IndicatorId
    headline: str
    # The change that goes with the headline; its value may be null.
    change: ChangeField


class UnusualIndicator(ContractModel):
    """An indicator out of the ordinary (4.2)."""

    id: IndicatorId
    # The change that decides, and the one that the phrase talks about.
    change: ChangeField
    phrase: str


class LatestUpdate(ContractModel):
    """An indicator in the list of the latest updates (4.1)."""

    id: IndicatorId
    headline: str
    # Calendar day in Madrid.
    first_captured_on: date


class FrontPageResponse(ContractModel):
    """Body of GET /front-page."""

    # Null if no indicator has data in its last period.
    lead: Lead | None
    unusual: Annotated[list[UnusualIndicator], Field(max_length=3)]
    latest_updates: Annotated[list[LatestUpdate], Field(max_length=5)]
