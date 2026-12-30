// Own notices of each indicator, approved by Pablo on 2026-12-28 and 2026-12-30
// (docs/diseno/especificacion-pantallas.md, section 5.3). They live here and
// not in the API because their full explanation will be in Metodología.
import type { IndicatorId } from "./api/indicator";

interface Notice {
  readonly title: string;
  readonly text: string;
}

const UNEMPLOYMENT: Notice = {
  title: "Los últimos meses pueden cambiar",
  text: "Son estimaciones provisionales: Eurostat las calcula mientras no tiene la encuesta trimestral. No llevan (p) porque Eurostat no los marca en los datos.",
};
const INDUSTRY: Notice = {
  title: "Toda la serie puede cambiar",
  text: "Toda la serie es provisional, no solo el último dato: se recalcula entera con cada actualización del ajuste estacional.",
};

export const NOTICES: Partial<Record<IndicatorId, Notice>> = {
  "unemployment-rate": UNEMPLOYMENT,
  "unemployment-rate-men": UNEMPLOYMENT,
  "unemployment-rate-women": UNEMPLOYMENT,
  "unemployment-rate-under-25": UNEMPLOYMENT,
  "industrial-production": INDUSTRY,
  "capital-goods-production": INDUSTRY,
  "consumer-confidence": {
    title: "Siete meses son estimaciones",
    text: "De octubre de 2024 a abril de 2025, los datos son estimaciones de la Comisión Europea, por un cambio de proveedor de la encuesta. La Comisión también ajustó los datos anteriores para que la serie sea coherente.",
  },
  "home-sales": {
    title: "Datos desde 2007",
    text: "Los datos empiezan en 2007. La serie no está desestacionalizada: por eso la variación es frente al mismo mes del año anterior, y las demás comparaciones usan medias de 12 meses.",
  },
  "ten-year-bond-yield": {
    title: "El bono en 2011 y 2012",
    text: "En 2011 y 2012 reflejó la crisis de deuda (la prima de riesgo), más que adelantarse a ella.",
  },
  inflation: {
    title: "Qué dice la variación",
    text: "Es la subida de los precios en un año. La variación compara esa cifra con la del mes anterior; no es lo que subieron los precios en el mes.",
  },
};

export const SCALE_NOTICES: Partial<Record<IndicatorId, string>> = {
  "unemployment-rate-under-25":
    "La escala de este gráfico es distinta de la de los otros grupos.",
};
