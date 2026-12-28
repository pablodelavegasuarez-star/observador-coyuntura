// The addresses of the site. The names are here as well as in the API so that
// the title and the heading do not wait for it: pages.test.ts checks that they
// are the same.
import type { IndicatorId } from "./api/indicator";

export interface Group {
  readonly id: IndicatorId;
  readonly name: string;
  /** Text of its button. */
  readonly label: string;
  /** Value of "grupo" in the address; null for the one shown by default. */
  readonly parameter: string | null;
}

export interface IndicatorPage {
  readonly id: IndicatorId;
  readonly slug: string;
  readonly name: string;
  /** Only the unemployment rate has groups. */
  readonly groups?: readonly Group[];
}

const UNEMPLOYMENT: IndicatorPage = {
  id: "unemployment-rate",
  slug: "tasa-de-paro",
  name: "Tasa de paro",
  groups: [
    {
      id: "unemployment-rate",
      name: "Tasa de paro",
      label: "Total",
      parameter: null,
    },
    {
      id: "unemployment-rate-men",
      name: "Tasa de paro de hombres",
      label: "Hombres",
      parameter: "hombres",
    },
    {
      id: "unemployment-rate-women",
      name: "Tasa de paro de mujeres",
      label: "Mujeres",
      parameter: "mujeres",
    },
    {
      id: "unemployment-rate-under-25",
      name: "Tasa de paro de menores de 25 años",
      label: "Menores de 25",
      parameter: "menores-de-25",
    },
  ],
};

export const INDICATOR_PAGES: readonly IndicatorPage[] = [
  { id: "gdp", slug: "pib", name: "PIB" },
  {
    id: "industrial-production",
    slug: "produccion-industrial",
    name: "Producción industrial",
  },
  {
    id: "capital-goods-production",
    slug: "bienes-de-equipo",
    name: "Bienes de equipo",
  },
  {
    id: "household-consumption",
    slug: "consumo-de-los-hogares",
    name: "Consumo de los hogares",
  },
  UNEMPLOYMENT,
  {
    id: "construction-employment-expectations",
    slug: "empleo-previsto-en-la-construccion",
    name: "Empleo previsto en la construcción",
  },
  {
    id: "consumer-confidence",
    slug: "confianza-del-consumidor",
    name: "Confianza del consumidor",
  },
  {
    id: "capacity-utilisation",
    slug: "uso-de-la-capacidad-productiva",
    name: "Uso de la capacidad productiva",
  },
  {
    id: "household-debt",
    slug: "deuda-de-los-hogares",
    name: "Deuda de los hogares",
  },
  {
    id: "household-financing-growth",
    slug: "financiacion-a-los-hogares",
    name: "Financiación a los hogares",
  },
  {
    id: "household-saving-rate",
    slug: "tasa-de-ahorro",
    name: "Tasa de ahorro",
  },
  {
    id: "doubtful-loans-ratio",
    slug: "creditos-dudosos",
    name: "Créditos dudosos",
  },
  {
    id: "home-sales",
    slug: "compraventa-de-viviendas",
    name: "Compraventa de viviendas",
  },
  {
    id: "ten-year-bond-yield",
    slug: "bono-del-estado",
    name: "Bono a 10 años",
  },
  { id: "inflation", slug: "inflacion", name: "Inflación" },
];

export const INDEX_PATH = "/indicadores";

export type Page =
  | { readonly kind: "indicator"; readonly key: string; page: IndicatorPage }
  | { readonly kind: "index"; readonly key: string }
  | { readonly kind: "not-found"; readonly key: string };

/** What each address shows. Until there is a front page, "/" is unemployment. */
export function findPage(path: string): Page {
  const clean = path.replace(/\/+$/, "");
  if (clean === INDEX_PATH) {
    return { kind: "index", key: "index" };
  }
  const page =
    clean === ""
      ? UNEMPLOYMENT
      : INDICATOR_PAGES.find(({ slug }) => clean === `${INDEX_PATH}/${slug}`);
  return page === undefined
    ? { kind: "not-found", key: `not-found ${clean}` }
    : { kind: "indicator", key: page.id, page };
}

/** The group of the address; an unknown one shows the default. */
export function findGroup(
  groups: readonly Group[],
  search: string,
): Group | undefined {
  const parameter = new URLSearchParams(search).get("grupo");
  return groups.find((group) => group.parameter === parameter) ?? groups[0];
}

export function pagePath(page: IndicatorPage, group?: Group): string {
  const parameter = group?.parameter ?? null;
  return `${INDEX_PATH}/${page.slug}${parameter === null ? "" : `?grupo=${parameter}`}`;
}
