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
  readonly block: string;
  /** Main figure of its card on the front page (section 4.5 of the
      specification of the screens). */
  readonly figure: "level" | "yearly_change";
  /** Lines that its unit takes under the figure, without the "%". */
  readonly unitLines: 0 | 1 | 2;
  /** Changes that it has (rule R2). With the lines of the unit, it keeps the
      place of the data while it loads. */
  readonly changes: 1 | 2;
  /** Only the unemployment rate has groups. */
  readonly groups?: readonly Group[];
}

const UNEMPLOYMENT: IndicatorPage = {
  id: "unemployment-rate",
  slug: "tasa-de-paro",
  name: "Tasa de paro",
  block: "Empleo",
  figure: "level",
  unitLines: 1,
  changes: 2,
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
  {
    id: "gdp",
    slug: "pib",
    name: "PIB",
    block: "Actividad",
    figure: "yearly_change",
    unitLines: 2,
    changes: 2,
  },
  {
    id: "industrial-production",
    slug: "produccion-industrial",
    name: "Producción industrial",
    block: "Actividad",
    figure: "yearly_change",
    unitLines: 1,
    changes: 2,
  },
  {
    id: "capital-goods-production",
    slug: "bienes-de-equipo",
    name: "Bienes de equipo",
    block: "Actividad",
    figure: "yearly_change",
    unitLines: 1,
    changes: 2,
  },
  {
    id: "household-consumption",
    slug: "consumo-de-los-hogares",
    name: "Consumo de los hogares",
    block: "Actividad",
    figure: "yearly_change",
    unitLines: 2,
    changes: 2,
  },
  UNEMPLOYMENT,
  {
    id: "construction-employment-expectations",
    slug: "empleo-previsto-en-la-construccion",
    name: "Empleo previsto en la construcción",
    block: "Empleo",
    figure: "level",
    unitLines: 1,
    changes: 2,
  },
  {
    id: "consumer-confidence",
    slug: "confianza-del-consumidor",
    name: "Confianza del consumidor",
    block: "Confianza",
    figure: "level",
    unitLines: 1,
    changes: 2,
  },
  {
    id: "capacity-utilisation",
    slug: "uso-de-la-capacidad-productiva",
    name: "Uso de la capacidad productiva",
    block: "Confianza",
    figure: "level",
    unitLines: 1,
    changes: 2,
  },
  {
    id: "household-debt",
    slug: "deuda-de-los-hogares",
    name: "Deuda de los hogares",
    block: "Hogares y crédito",
    figure: "level",
    unitLines: 1,
    changes: 1,
  },
  {
    id: "household-financing-growth",
    slug: "financiacion-a-los-hogares",
    name: "Financiación a los hogares",
    block: "Hogares y crédito",
    figure: "level",
    unitLines: 1,
    changes: 1,
  },
  {
    id: "household-saving-rate",
    slug: "tasa-de-ahorro",
    name: "Tasa de ahorro",
    block: "Hogares y crédito",
    figure: "level",
    unitLines: 1,
    changes: 2,
  },
  {
    id: "doubtful-loans-ratio",
    slug: "creditos-dudosos",
    name: "Créditos dudosos",
    block: "Hogares y crédito",
    figure: "level",
    unitLines: 0,
    changes: 1,
  },
  {
    id: "home-sales",
    slug: "compraventa-de-viviendas",
    name: "Compraventa de viviendas",
    block: "Vivienda",
    figure: "level",
    unitLines: 1,
    changes: 1,
  },
  {
    id: "ten-year-bond-yield",
    slug: "bono-del-estado",
    name: "Bono a 10 años",
    block: "Mercados y precios",
    figure: "level",
    unitLines: 0,
    changes: 1,
  },
  {
    id: "inflation",
    slug: "inflacion",
    name: "Inflación",
    block: "Mercados y precios",
    figure: "level",
    unitLines: 1,
    changes: 1,
  },
];

export interface Block {
  readonly name: string;
  /** Its place in the page with all of them: "/indicadores#vivienda". */
  readonly anchor: string;
  readonly pages: readonly IndicatorPage[];
}

/** "Hogares y crédito" -> "hogares-y-credito" */
function anchorOf(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replaceAll(" ", "-");
}

/** In the order of the indicators, which is that of the API. */
export const BLOCKS: readonly Block[] = [
  ...new Set(INDICATOR_PAGES.map(({ block }) => block)),
].map((name) => ({
  name,
  anchor: anchorOf(name),
  pages: INDICATOR_PAGES.filter(({ block }) => block === name),
}));

/** The four fixed figures of the front page, in their order. */
export const FIXED_IDS = [
  "gdp",
  "unemployment-rate",
  "inflation",
  "household-debt",
] as const satisfies readonly IndicatorId[];

export const FRONT_PATH = "/";
export const FRONT_NAME = "La economía española, hoy";
export const INDEX_PATH = "/indicadores";
/** Counted, so that a new indicator does not leave it wrong. */
export const INDEX_NAME = `Los ${String(INDICATOR_PAGES.length)} indicadores`;
export const FACE_PATH = "/cara-a-cara";
export const FACE_NAME = "Elige dos indicadores y míralos juntos";

export const SITUATION_PATH = "/donde-estamos";
export const SITUATION_NAME = "Dónde estamos";

export const RADIOGRAPHY_PATH = "/radiografia";
export const RADIOGRAPHY_NAME = "Radiografía";

export type Page =
  | { readonly kind: "indicator"; readonly key: string; page: IndicatorPage }
  | { readonly kind: "front"; readonly key: string }
  | { readonly kind: "index"; readonly key: string }
  | { readonly kind: "situation"; readonly key: string }
  | { readonly kind: "radiography"; readonly key: string }
  | { readonly kind: "face-to-face"; readonly key: string }
  | { readonly kind: "not-found"; readonly key: string };

/** The page of an indicator; the groups of the unemployment rate have none. */
export function pageOf(id: IndicatorId): IndicatorPage | undefined {
  return INDICATOR_PAGES.find((page) => page.id === id);
}

/** What each address shows. */
export function findPage(path: string): Page {
  const clean = path.replace(/\/+$/, "");
  if (clean === "") {
    return { kind: "front", key: "front" };
  }
  if (clean === INDEX_PATH) {
    return { kind: "index", key: "index" };
  }
  if (clean === SITUATION_PATH) {
    return { kind: "situation", key: "situation" };
  }
  if (clean === RADIOGRAPHY_PATH) {
    return { kind: "radiography", key: "radiography" };
  }
  if (clean === FACE_PATH) {
    return { kind: "face-to-face", key: "face-to-face" };
  }
  const page = INDICATOR_PAGES.find(
    ({ slug }) => clean === `${INDEX_PATH}/${slug}`,
  );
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

/** "Dónde estamos" at one moment; null for today. */
export function situationPath(parameter: string | null): string {
  return `${SITUATION_PATH}${parameter === null ? "" : `?momento=${encodeURIComponent(parameter)}`}`;
}
