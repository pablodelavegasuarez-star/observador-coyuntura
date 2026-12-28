// Own notices of each indicator, approved by Pablo on 2026-12-28
// (docs/diseno/especificacion-pantallas.md, section 5.3). They live here and
// not in the API because their full explanation will be in Metodología.
import type { IndicatorId } from "./api/indicator";

const UNEMPLOYMENT =
  "Los últimos meses son estimaciones provisionales: Eurostat las calcula mientras no tiene la encuesta trimestral. No llevan (p) porque Eurostat no los marca en los datos.";
const INDUSTRY =
  "Toda la serie es provisional, no solo el último dato: se recalcula entera con cada actualización del ajuste estacional.";

export const NOTICES: Partial<Record<IndicatorId, string>> = {
  "unemployment-rate": UNEMPLOYMENT,
  "unemployment-rate-men": UNEMPLOYMENT,
  "unemployment-rate-women": UNEMPLOYMENT,
  "unemployment-rate-under-25": UNEMPLOYMENT,
  "industrial-production": INDUSTRY,
  "capital-goods-production": INDUSTRY,
  "consumer-confidence":
    "De octubre de 2024 a abril de 2025, los datos son estimaciones de la Comisión Europea, por un cambio de proveedor de la encuesta. La Comisión también ajustó los datos anteriores para que la serie sea coherente.",
  "home-sales":
    "Los datos empiezan en 2007. La serie no está desestacionalizada, así que solo mostramos la variación frente al mismo mes del año anterior.",
  "ten-year-bond-yield":
    "En 2011 y 2012 reflejó la crisis de deuda (la prima de riesgo), más que adelantarse a ella.",
  inflation:
    "Es la subida de los precios en un año. La variación compara esa cifra con la del mes anterior; no es lo que subieron los precios en el mes.",
};

export const SCALE_NOTICES: Partial<Record<IndicatorId, string>> = {
  "unemployment-rate-under-25":
    "La escala de este gráfico es distinta de la de los otros grupos.",
};
