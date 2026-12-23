# Experimento · Python puro o pandas para los cálculos de `analytics`

Mide cuánto tarda y qué resultado da el mismo cálculo escrito de varias formas. Aportó los datos para el [ADR-015](../adr/ADR-015-calculos-python-puro.md), que recoge la decisión; este documento solo recoge las mediciones.

> **El código se retiró del repositorio** el 2026-12-23, junto con el grupo de dependencias `experiments` (pandas y pandas-stubs), porque se eligió Python puro. Está en el historial, en el commit [`75c4bd2`](https://github.com/pablodelavegasuarez-star/observador-coyuntura/tree/75c4bd276d9d53fe9311cda0b23934bcd4ed1cfe/backend/experiments) ([PR #40](https://github.com/pablodelavegasuarez-star/observador-coyuntura/pull/40)).

**Cálculo:** variación interanual de la tasa de paro en puntos porcentuales ([especificación, §4](../datos/especificacion-cuadro.md#4-especificación-de-la-tasa-de-paro)): el valor de cada mes menos el de 12 meses antes. Los 12 primeros meses no tienen variación.

## Resultados (2026-12-23)

Medianas de 5 mediciones, en milisegundos.

| Serie | Versión | Cálculo | Conversión a `float64` | Suma |
| --- | --- | ---: | ---: | ---: |
| Paro real, 487 filas | Python puro (`Decimal`) | 0,059 | — | 0,059 |
| | pandas, columna entera | 0,084 | 0,228 | 0,313 |
| | pandas, fila a fila con `itertuples` | 0,338 | 0,228 | 0,566 |
| | pandas, fila a fila con `iterrows` | 6,540 | 0,228 | 6,768 |
| Sintética, 1.000.000 filas | Python puro (`Decimal`) | 389,788 | — | 389,788 |
| | pandas, columna entera | 3,459 | 305,074 | 308,534 |
| | pandas, fila a fila con `itertuples` | 489,608 | 305,074 | 794,682 |
| | pandas, fila a fila con `iterrows` | 13.377,448 | 305,074 | 13.682,522 |

| Importar pandas en un proceso nuevo | ms |
| --- | ---: |
| Primera vez en un entorno recién creado (Python compila sus ficheros) | 1.753,860 |
| Veces siguientes (mediana de 5) | 551,672 |

- **Conversión:** la base guarda `Decimal` y pandas calcula en coma flotante (`float64`), así que hay que convertir los valores y crear la tabla de pandas (`DataFrame`). Se hace una vez por serie, aunque después se hagan varios cálculos.
- **Suma:** cálculo más conversión, para un solo cálculo. No incluye importar pandas ni volver a pasar los resultados a `Decimal`.

**Equipo:** AMD Ryzen 5 5600G, 16 GB de RAM, Windows 11 Pro (10.0.26300).
**Versiones:** Python 3.13.18, pandas 3.1.2, numpy 2.5.5, uv 0.13.9.

## ¿Dan el mismo resultado?

Las tres variantes de pandas dan exactamente lo mismo entre sí. Frente a Python puro:

| Serie | Iguales sin redondear | Iguales con un decimal | Diferencia máxima |
| --- | ---: | ---: | ---: |
| Paro real | 87 de 475 | 475 de 475 | 2,84 × 10⁻¹⁵ p. p. |
| Sintética | 410.524 de 999.988 | 999.988 de 999.988 | 2,84 × 10⁻¹⁵ p. p. |

`Decimal` guarda las cifras en base 10, como las publica Eurostat: 10,3 − 10,4 da −0,1. La coma flotante (*floating point*) las guarda en base 2, donde 10,3 y 10,4 no tienen representación exacta: la misma resta da −0,09999999999999964.

La diferencia desaparece al redondear a un decimal, la precisión de la fuente. Sin redondear importa al **comparar**: dos meses con la misma variación pueden salir distintos, lo que afecta a los empates de un récord o de un percentil y a los umbrales.

## Cómo repetirlo

Hay que recuperar el commit en una carpeta aparte (*worktree*, copia de trabajo), sin tocar la rama actual. Desde la raíz del repositorio:

```
git worktree add ../experimento-analytics 75c4bd2
cd ../experimento-analytics/backend
uv run --isolated --locked --group experiments python experiments/benchmark.py
```

Tarda algo menos de 2 minutos y no necesita red ni base de datos una vez descargadas las dependencias. `--isolated` usa un entorno temporal, así que pandas no se queda instalado. Al terminar, desde la raíz del repositorio, `git worktree remove ../experimento-analytics` borra la copia. Conviene no usar el equipo mientras mide.

- **Serie real:** `backend/tests/fixtures/eurostat/une_rt_m_TOTAL_T_full.json`, respuesta completa de Eurostat del 2026-12-14 (1986-04 a 2026-10, sin huecos), leída con el parser del producto.
- **Serie sintética:** valores ficticios de 5,0 a 30,0 con un decimal y semilla fija (20261223).

## Límites

- Los tiempos valen para este equipo, no para Render ni la CI, y cambian de una ejecución a otra: en una anterior del mismo día, Python puro tardó 497 ms con el millón de filas.
- Es un solo cálculo, una resta. No mide otros, como los percentiles, ni la memoria.
- Los meses son números enteros consecutivos, no fechas: un millón de meses son 83.333 años y las fechas de Python terminan en el 9999.
- Todas las versiones restan por posición, 12 filas atrás. Antes se comprueba que no falta ningún mes; con un hueco, el resultado sería erróneo.

## Qué no cubrió la CI

La CI solo pasó al código del experimento el linter y el formato (ruff). La comprobación de tipos, las pruebas y la auditoría de vulnerabilidades del grupo `experiments` se pasaban en local.
