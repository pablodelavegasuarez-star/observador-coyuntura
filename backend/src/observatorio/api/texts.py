"""What is written about each indicator, in Spanish and ready to show (P12).

The only place for these texts; the sentences of the front page are in
phrases.py. Same content as the tables of
docs/diseno/especificacion-pantallas.md ("Nombres públicos" and section 4.5);
the tests compare them. The names of the breakdowns are in the contract.
"""

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Final

from observatorio.api.indicator_models import IndicatorId


@dataclass(frozen=True)
class Texts:
    """The texts of one indicator."""

    name: str
    what_it_measures: str
    # Only if the public name is a shorter one.
    technical_name: str | None = None


# The breakdowns by sex and age share it: they measure the same in each group.
_UNEMPLOYMENT: Final = "Qué parte de quienes trabajan o buscan trabajo no lo encuentra"

TEXTS: Final[Mapping[IndicatorId, Texts]] = {
    "gdp": Texts(
        "PIB",
        "Lo que produce el país, descontada la subida de precios",
    ),
    "industrial-production": Texts(
        "Producción industrial",
        "Lo que producen las fábricas, las minas y la energía",
    ),
    "capital-goods-production": Texts(
        "Bienes de equipo",
        "Fabricación de maquinaria y equipos para empresas",
        technical_name="Producción de bienes de equipo",
    ),
    "household-consumption": Texts(
        "Consumo de los hogares",
        "Lo que gastan las familias, descontada la subida de precios",
    ),
    "unemployment-rate": Texts("Tasa de paro", _UNEMPLOYMENT),
    "construction-employment-expectations": Texts(
        "Empleo previsto en la construcción",
        "Por encima de cero, más empresas piensan contratar que despedir",
        technical_name="Expectativas de empleo en la construcción",
    ),
    "consumer-confidence": Texts(
        "Confianza del consumidor",
        "Por debajo de cero, pesan más las respuestas pesimistas",
    ),
    "capacity-utilisation": Texts(
        "Uso de la capacidad productiva",
        "Qué parte de lo que podría producir la industria se usa",
        technical_name="Utilización de la capacidad productiva",
    ),
    "household-debt": Texts(
        "Deuda de los hogares",
        "Lo que deben las familias, comparado con el PIB",
    ),
    "household-financing-growth": Texts(
        "Financiación a los hogares",
        "Cuánto crece en un año la financiación que reciben",
        technical_name="Crecimiento de la financiación a los hogares",
    ),
    "household-saving-rate": Texts(
        "Tasa de ahorro",
        "Qué parte de su renta guardan las familias",
        technical_name="Tasa de ahorro de los hogares",
    ),
    "doubtful-loans-ratio": Texts(
        "Créditos dudosos",
        "Qué parte de los créditos corre riesgo de no pagarse",
        technical_name="Ratio de créditos dudosos",
    ),
    "home-sales": Texts(
        "Compraventa de viviendas",
        "Viviendas vendidas en el mes",
    ),
    "ten-year-bond-yield": Texts(
        "Bono a 10 años",
        "El interés que paga el Estado por endeudarse a diez años",
    ),
    "inflation": Texts(
        "Inflación",
        "Cuánto han subido los precios en un año",
        technical_name="Inflación (IPCA)",
    ),
    "unemployment-rate-men": Texts("Tasa de paro de hombres", _UNEMPLOYMENT),
    "unemployment-rate-women": Texts("Tasa de paro de mujeres", _UNEMPLOYMENT),
    "unemployment-rate-under-25": Texts(
        "Tasa de paro de menores de 25 años", _UNEMPLOYMENT
    ),
}
