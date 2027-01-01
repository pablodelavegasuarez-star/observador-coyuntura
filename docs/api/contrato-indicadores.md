# Contrato de la API · Indicadores

- **Estado:** aceptado y construido. Sustituye al contrato de la tasa de paro (2026-12-23), que se retiró con el pull request de los endpoints. La pantalla publicada, que solo muestra el paro, sigue funcionando sin cambios.
- **Fecha:** 2026-12-28. Ampliado el 2026-12-30 con `GET /indicators/{id}/moments` y el campo `comparison_basis`, y el 2027-01-01 con `GET /situation`, las preguntas de `GET /front-page` y `GET /indicators/{id}/main-series`.
- **Decide:** Pablo
- **Reglas de origen:** [especificación del cuadro](../datos/especificacion-cuadro.md), R1 a R12, §3 a §9 y §13.
- **Código:** [modelos](../../backend/src/observatorio/api/indicator_models.py), [definiciones de los 18](../../backend/src/observatorio/api/definitions.py) y [endpoints](../../backend/src/observatorio/api/indicators.py).
- **OpenAPI:** [`openapi.json`](openapi.json), generado desde la API. De él salen los tipos del frontend ([ADR-016](../adr/ADR-016-tipos-del-contrato.md)).

## Peticiones

| Petición | Devuelve | Parámetros |
|---|---|---|
| `GET /indicators` | La lista de los 18 indicadores. No necesita la base de datos | Ninguno |
| `GET /indicators/{id}` | Un indicador, con su historia | `from` y `to`, opcionales |
| `GET /indicators/{id}/moments` | El indicador hoy, frente a cualquier otro momento | Ninguno |
| `GET /indicators/{id}/main-series` | La serie de la cifra principal del indicador | Ninguno |
| `GET /front-page` | Qué indicadores destaca la portada y las seis preguntas del último año, con sus textos | Ninguno |
| `GET /situation` | Qué indicadores están bien o mal, y cuáles van a mejor o a peor | Ninguno |

Sin usuario. Solo se admite GET; cualquier otro método da 405 (ver «Errores»). Si todo va bien, responden 200 con el JSON que se describe aquí.

`GET /indicators/`, con barra final, responde igual que `GET /indicators`, sin redirección y con las mismas reglas; la dirección oficial, la única que aparece en OpenAPI, es la que no lleva barra. 2026-12-28. **Decide: Pablo.** `GET /front-page/` y `GET /situation/` siguen la misma regla.

### Filtro por fechas

- `from` y `to` son el primer y el último periodo de `series`, **ambos incluidos**. Se puede enviar uno, los dos o ninguno.
- Van en el formato de la serie: `2008-07` si es mensual, `2008-Q3` si es trimestral. Ejemplos: `/indicators/inflation?from=2008-07&to=2009-12` y `/indicators/gdp?from=2008-Q3`.
- **El filtro solo recorta `series`.** El último dato, las variaciones, los percentiles, el mínimo y el máximo, las comparaciones, los episodios y `late_start` no cambian.
- Un rango válido sin datos (por ejemplo, anterior a 2000 o futuro) responde 200 con `series` vacía. Un rango que solo coincide en parte con la historia devuelve la parte que coincide.

## Los 18 indicadores

Quince indicadores del cuadro y tres desgloses de la tasa de paro, en el orden en que los devuelve `GET /indicators`. El cuadro sigue teniendo quince: los desgloses se reconocen porque `breakdown_of` no es null.

| Orden | `id` | `name` | `block` | `frequency` | `breakdown_of` |
|---|---|---|---|---|---|
| 1 | `gdp` | PIB | Actividad | `Q` | null |
| 2 | `industrial-production` | Producción industrial | Actividad | `M` | null |
| 3 | `capital-goods-production` | Bienes de equipo | Actividad | `M` | null |
| 4 | `household-consumption` | Consumo de los hogares | Actividad | `Q` | null |
| 5 | `unemployment-rate` | Tasa de paro | Empleo | `M` | null |
| 6 | `construction-employment-expectations` | Empleo previsto en la construcción | Empleo | `M` | null |
| 7 | `consumer-confidence` | Confianza del consumidor | Confianza | `M` | null |
| 8 | `capacity-utilisation` | Uso de la capacidad productiva | Confianza | `Q` | null |
| 9 | `household-debt` | Deuda de los hogares | Hogares y crédito | `Q` | null |
| 10 | `household-financing-growth` | Financiación a los hogares | Hogares y crédito | `M` | null |
| 11 | `household-saving-rate` | Tasa de ahorro | Hogares y crédito | `Q` | null |
| 12 | `doubtful-loans-ratio` | Créditos dudosos | Hogares y crédito | `M` | null |
| 13 | `home-sales` | Compraventa de viviendas | Vivienda | `M` | null |
| 14 | `ten-year-bond-yield` | Bono a 10 años | Mercados y precios | `M` | null |
| 15 | `inflation` | Inflación | Mercados y precios | `M` | null |
| 16 | `unemployment-rate-men` | Tasa de paro de hombres | Empleo | `M` | `unemployment-rate` |
| 17 | `unemployment-rate-women` | Tasa de paro de mujeres | Empleo | `M` | `unemployment-rate` |
| 18 | `unemployment-rate-under-25` | Tasa de paro de menores de 25 años | Empleo | `M` | `unemployment-rate` |

### Datos de cada indicador

- **Variación corta:** `monthly_change` en las series mensuales y `quarterly_change` en las trimestrales.
- **Publicada:** se toma de la serie que se indica, y `calculated` es `false`. **Calculada:** la calculamos nosotros, y `calculated` es `true` (R8). **Null:** el indicador no lleva esa variación, por la regla que se indica.
- **Decimales:** nivel / variaciones. Son `level_decimals` y `change_decimals`.

| `id` | Serie del nivel (`source.series_code`) | `unit` | `adjustment` | Variación corta | `yearly_change` | Unidad de la variación | Decimales |
|---|---|---|---|---|---|---|---|
| `gdp` | `namq_10_gdp.Q.CLV20_MEUR.SCA.B1GQ.ES` | Millones de euros, volúmenes encadenados (referencia 2020) | Desestacionalizada y corregida de calendario | Publicada: `namq_10_gdp.Q.CLV_PCH_PRE.SCA.B1GQ.ES` | Publicada: `namq_10_gdp.Q.CLV_PCH_SM.SCA.B1GQ.ES` | % | 0 / 1 |
| `industrial-production` | `sts_inpr_m.M.PRD.B-D.SCA.I21.ES` | Índice, 2021 = 100 | Desestacionalizada y corregida de calendario | Publicada: `sts_inpr_m.M.PRD.B-D.SCA.PCH_PRE.ES` | Calculada | % | 1 / 1 |
| `capital-goods-production` | `sts_inpr_m.M.PRD.MIG_CAG.SCA.I21.ES` | Índice, 2021 = 100 | Desestacionalizada y corregida de calendario | Publicada: `sts_inpr_m.M.PRD.MIG_CAG.SCA.PCH_PRE.ES` | Calculada | % | 1 / 1 |
| `household-consumption` | `namq_10_fcs.Q.CLV20_MEUR.SCA.P31_S14.ES` | Millones de euros, volúmenes encadenados (referencia 2020) | Desestacionalizada y corregida de calendario | Publicada: `namq_10_fcs.Q.CLV_PCH_PRE.SCA.P31_S14.ES` | Publicada: `namq_10_fcs.Q.CLV_PCH_SM.SCA.P31_S14.ES` | % | 0 / 1 |
| `unemployment-rate` | `une_rt_m.M.SA.TOTAL.PC_ACT.T.ES` | % de la población activa | Desestacionalizada | Calculada | Calculada | p. p. | 1 / 1 |
| `construction-employment-expectations` | `ei_bsbu_m_r2.M.BS-CEME-BAL.SA.ES` | Saldo de respuestas | Desestacionalizada | Calculada | Calculada | puntos | 1 / 1 |
| `consumer-confidence` | `ei_bssi_m_r2.M.BS-CSMCI-BAL.SA.ES` | Saldo de respuestas | Desestacionalizada | Calculada | Calculada | puntos | 1 / 1 |
| `capacity-utilisation` | `ei_bsin_q_r2.Q.BS-ICU-PC.SA.ES` | % de la capacidad | Desestacionalizada | Calculada | Calculada | p. p. | 1 / 1 |
| `household-debt` | `nasq_10_f_bs.Q.PC_GDP.S14_S15.LIAB.F4.ES` | % del PIB | Sin ajustar | Null (R2) | Calculada | p. p. | 1 / 1 |
| `household-financing-growth` | `DCF_M.N.ES.W0.S1M.S1.N.L.LE.FD.T._Z.XDC._T.M.V.TVA._T` | % (tasa interanual) | Sin ajustar | Calculada | Null (N1) | p. p. | 1 / 1 |
| `household-saving-rate` | `nasq_10_ki.Q.PC.SCA.SRG_S14_S15.S14_S15.ES` | % de la renta disponible bruta | Desestacionalizada y corregida de calendario | Calculada | Calculada | p. p. | 1 / 1 |
| `doubtful-loans-ratio` | `D_BEEA2020` | % | Sin ajustar | Null (R2) | Calculada | p. p. | 1 / 1 |
| `home-sales` | `ETDP1826` | Número de viviendas | Sin ajustar | Null (R2) | Calculada | % | 0 / 1 |
| `ten-year-bond-yield` | `D_G2B1I0ZP` | % | Sin ajustar | Null (R2) | Calculada | p. p. | 2 / 2 |
| `inflation` | `prc_hicp_minr.M.RCH_A.TOTAL.ES` | % (tasa interanual) | Sin ajustar | Calculada | Null (§5) | p. p. | 1 / 1 |
| `unemployment-rate-men` | `une_rt_m.M.SA.TOTAL.PC_ACT.M.ES` | % de la población activa | Desestacionalizada | Calculada | Calculada | p. p. | 1 / 1 |
| `unemployment-rate-women` | `une_rt_m.M.SA.TOTAL.PC_ACT.F.ES` | % de la población activa | Desestacionalizada | Calculada | Calculada | p. p. | 1 / 1 |
| `unemployment-rate-under-25` | `une_rt_m.M.SA.Y_LT25.PC_ACT.T.ES` | % de la población activa | Desestacionalizada | Calculada | Calculada | p. p. | 1 / 1 |

En `household-financing-growth` y en `inflation` el nivel ya es una tasa interanual publicada por la fuente. Por eso su única variación es la diferencia frente al mes anterior (§5, N1).

## Reglas generales

1. **Todos los campos están siempre.** «Sin dato» es `null`; nunca se omite el campo.
2. **Los periodos van como `"2026-10"` o `"2026-Q3"`**, no como fecha completa: el navegador puede cambiar de mes una fecha completa según la zona horaria. El frontend no los convierte a un instante con hora.
3. **Los valores son números JSON, no textos.** La API calcula con los valores exactos y redondea al final, a los decimales del indicador. Los empates se alejan de cero: con un decimal, 12,25 es 12,3 y −12,25 es −12,3. El cero va sin signo.
4. **El frontend no calcula ni redondea.** Solo da formato: coma decimal y siempre los decimales que indican `level_decimals` y `change_decimals`. Los percentiles llevan siempre uno. JSON no distingue `10` de `10.0`, así que un 10 con un decimal se muestra como «10,0».
5. **Los textos fijos** (nombre, nombre técnico, «Qué mide», bloque, unidad, ajuste) llegan escritos en español y se muestran tal cual, con una excepción: la unidad `p. p.` se muestra como «puntos» ([P13](../diseno/especificacion-pantallas.md#2-reglas-comunes)). 2026-12-28. **Decide: Pablo.**

## Respuesta de `GET /indicators`

Un objeto con un solo campo, `indicators`: la lista de los 18, con los cinco campos de la primera tabla (`id`, `name`, `block`, `frequency`, `breakdown_of`).

## Respuesta de `GET /indicators/{id}`

Hay **una forma por periodicidad**, y `frequency` dice cuál es: `"M"`, mensual, o `"Q"`, trimestral. En OpenAPI es una unión discriminada (*discriminated union*) por ese campo. Si algún día entra un dato semestral o anual, tendrá su propia forma.

Solo cambian estos campos:

| Mensual (`"M"`) | Trimestral (`"Q"`) |
|---|---|
| `monthly_change`, frente al mes anterior | `quarterly_change`, frente al trimestre anterior |
| `episodes[].first_month` y `last_month` | `episodes[].first_quarter` y `last_quarter` |
| Periodos `"2008-07"` | Periodos `"2008-Q3"` |

### Campos

| Campo | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `id`, `name`, `block`, `frequency` | texto | No | Primera tabla |
| `technical_name` | texto | Sí | Nombre técnico, en los siete indicadores cuyo nombre público es más corto ([nombres públicos](../diseno/especificacion-pantallas.md#nombres-públicos), columna «Antes»). Null en los otros ocho y en los desgloses |
| `what_it_measures` | texto | No | Frase «Qué mide» ([especificación de las pantallas, 4.5](../diseno/especificacion-pantallas.md#45-los-15-indicadores-por-bloques)). Los desgloses llevan la de la tasa de paro |
| `breakdown_of` | texto | Sí | `id` del indicador principal; null si no es un desglose |
| `unit` | texto | No | Segunda tabla. Es la unidad de `latest.value`, de `series[].value`, de `history_minimum` y `history_maximum`, y de `reference` y `current` en las comparaciones |
| `adjustment` | texto | No | Segunda tabla (R1) |
| `level_decimals` | 0, 1 o 2 | No | Decimales de `latest.value`, `series[].value`, `history_minimum`, `history_maximum`, `reference` y `current` |
| `change_decimals` | 0, 1 o 2 | No | Decimales de `value` en las variaciones y de `difference` |
| `comparison_basis` | texto | No | Qué comparación con las crisis es la principal: `"point"`, punto contra punto, o `"average"`, media contra media. Solo `home-sales` lleva `"average"` (§7). Es también la medida de `GET /indicators/{id}/moments`. 2026-12-30. **Decide: Pablo.** |
| `late_start` | periodo | Sí | Primer periodo de la serie, solo si es posterior a 2000-01 o 2000-Q1 (R5); si no, null. Si no es null, la pantalla marca que la historia empieza tarde. Hoy solo ocurre en `home-sales`: `"2007-01"` |
| `latest` | objeto | No | Último periodo de la serie completa. Mismos campos que un elemento de `series`. Con filtro, puede no estar en `series` |
| `monthly_change` o `quarterly_change` | objeto | Sí | Variación del último periodo frente al anterior. Ver «Variaciones» |
| `yearly_change` | objeto | Sí | Variación del último periodo frente al mismo de un año antes. Ver «Variaciones» |
| `percentile` | número de 0 a 100 | Sí | Percentil del **nivel** (R11) |
| `history_minimum`, `history_maximum` | número | Sí | Mínimo y máximo del **nivel** desde 2000. Ver «Mínimo y máximo» |
| `comparisons` | lista de objetos | No | Una por crisis, en el orden de `episodes`. Ver «Comparaciones» |
| `series` | lista de objetos | No | Todos los periodos de la historia, en orden y sin saltos, recortados por el filtro. Vacía si el filtro no deja ninguno |
| `series[].period` | periodo | No | |
| `series[].value` | número | Sí | |
| `series[].flag` | texto | Sí | Bandera de la fuente. Ver «Banderas» |
| `episodes` | lista de objetos | No | Los tres episodios de crisis (§6), en orden. Los límites son el primer y el último periodo marcados como recesión, ambos incluidos |
| `episodes[].label` | texto | No | `"2008"`, `"2012"` o `"2020"` |
| `source` | objeto | No | Ver «Fuente» |

**Inicio de la historia.** `series` empieza en 2000-01 o 2000-Q1; si la fuente empieza después, en su primer periodo (R5). No se rellenan los periodos anteriores.

**Periodo ausente.** Si a la base le falta un periodo intermedio, la API lo envía con `value` y `flag` a null, y la gráfica deja un hueco.

**Último periodo vacío.** Si el último periodo existe pero no tiene valor, `latest` es ese periodo con `value` null. No se retrocede al anterior (R11). El percentil del nivel, las variaciones calculadas y el valor actual de las comparaciones también son null.

### Mínimo y máximo

- Son los de toda la historia que muestra la API: desde 2000 o, si la serie empieza después, desde su primer periodo. El filtro por fechas no los cambia.
- Los periodos vacíos no cuentan. Si ninguno tiene valor, los dos son null. Si solo uno lo tiene, los dos son iguales. Si el último periodo está vacío, siguen teniendo valor.
- **No llevan fecha a propósito.** El mismo mínimo o máximo puede repetirse en varios periodos: el mínimo del paro de hombres, 6,1 %, sale en más de un mes. Una sola fecha, sin más explicación, sería engañosa. `GET /indicators/{id}/moments` sí da un periodo, con una regla escrita: el más reciente.

2026-12-28. **Decide: Pablo.**

### Variaciones

| Campo | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `value` | número | Sí | Null si falta el dato |
| `unit` | texto | No | `"%"`, `"p. p."` (puntos porcentuales; en pantalla, «puntos») o `"puntos"` (R4) |
| `calculated` | booleano | No | `true` si la calculamos nosotros: la pantalla la marca con un asterisco. `false` si la publica la fuente (R8), aunque `value` sea null |
| `flag` | texto | Sí | Bandera de la variación publicada (R7). Siempre null en las calculadas |
| `percentile` | número de 0 a 100 | Sí | Percentil de esta variación entre las del mismo tipo desde 2000 (R11) |

**Hay dos formas de «no hay variación», y no significan lo mismo:**

| Qué llega | Qué significa | Ejemplo | Qué hace la pantalla |
|---|---|---|---|
| El campo entero es null | El indicador **no lleva** esa variación, por R2, o por §5 y N1. Es siempre así, sea cual sea el dato | `"monthly_change": null` en `home-sales` | No muestra esa variación |
| Un objeto con `value` null | El indicador **sí la lleva**, pero falta un dato para este periodo (R12) | `"yearly_change": {"value": null, "unit": "p. p.", "calculated": true, "flag": null, "percentile": null}` | Muestra «sin dato» |

**Variación publicada:** se toma del **mismo periodo que `latest`**. Si la serie publicada no tiene ese periodo, `value`, `flag` y `percentile` son null. Nunca se usa otro periodo. Si la serie publicada no se ha cargado nunca, la respuesta es 503 (ver «Errores»).

- **Variación publicada más reciente que el nivel:** ocurre si falla la ingesta del nivel. Los periodos posteriores a `latest` se ignoran, también en el percentil. 2026-12-28. **Decide: Pablo.**
- **Consulta durante una ingesta:** el nivel y sus variaciones se leen en una sola transacción, pero la ingesta guarda cada serie en la suya ([ADR-014](../adr/ADR-014-ingesta-programada.md)). Una consulta entre dos guardados puede ver el nivel nuevo y la variación antigua. Si el nivel trae un periodo nuevo, la variación sale con `value`, `flag` y `percentile` a null, nunca con el dato de otro periodo. Si la fuente solo ha revisado un periodo que ya existía, sale la variación de ese mismo periodo anterior a la revisión, y la API no puede detectarlo. Se corrige al terminar la ingesta. Lo mismo pasa, hasta la siguiente ingesta correcta, si solo falla la serie de la variación. 2026-12-28. **Decide: Pablo.**

### Comparaciones

Cada elemento de `comparisons` compara la situación anterior a una crisis con la actual, siempre sobre el nivel (§7):

| Campo | Contenido |
|---|---|
| `label` | La misma etiqueta que el episodio |
| `average` | **Media contra media:** los 12 meses (o 4 trimestres) que terminan en el pico, frente a los últimos 12 meses (o 4 trimestres) |
| `point` | **Punto contra punto:** el último mes del trimestre del pico (o ese trimestre), frente al último dato |
| `point_reference_period` | Periodo de `point.reference`, en el formato de la serie: `"2008-06"` o `"2008-Q2"`. Nunca es null: la fecha es fija, aunque falte el valor |

`average` y `point` tienen los mismos campos:

| Campo | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `reference` | número | Sí | Valor antes de la crisis, en la unidad del indicador |
| `current` | número | Sí | Valor actual, en la unidad del indicador |
| `difference` | número | Sí | De `reference` a `current`. Null si falta cualquiera de los dos |
| `unit` | texto | No | Unidad de `difference`: la de las variaciones del indicador (R4) |

| Episodio | Media de referencia, mensual | Media de referencia, trimestral | Punto de referencia |
|---|---|---|---|
| 2008 | 2007-07 a 2008-06 | 2007-Q3 a 2008-Q2 | 2008-06 / 2008-Q2 |
| 2012 | 2010-01 a 2010-12 | 2010-Q1 a 2010-Q4 | 2010-12 / 2010-Q4 |
| 2020 | 2019-01 a 2019-12 | 2019-Q1 a 2019-Q4 | 2019-12 / 2019-Q4 |

- Una media a la que le falta algún periodo es null: no se calcula con los que quedan.
- **`difference` se calcula con los valores exactos y se redondea al final.** Por eso puede no coincidir con la resta (o el porcentaje) que saldría de los dos valores que se ven. No es un error, y la pantalla no debe recalcularla. 2026-12-28. **Decide: Pablo.**

### Fuente

| Campo | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `source.name` | texto | No | `"Eurostat"`, `"INE"` o `"Banco de España"` |
| `source.series_code` | texto | No | Código de la serie del nivel, como está guardado en la base. Los de las variaciones publicadas están en la segunda tabla |
| `source.url` | texto | No | Ver la tabla siguiente |
| `source.updated_on` | día | Sí | Última actualización de la serie del nivel según la fuente. **Siempre null en el Banco de España**, que no la publica (V4) |
| `source.fetched_on` | día | No | Última descarga de la serie del nivel |

Los días van como `"2026-12-02"`: el día natural en hora de Madrid.

| Indicadores | `source.name` | `source.url` | Qué abre |
|---|---|---|---|
| `gdp` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/namq_10_gdp/default/table?lang=en> | «Gross domestic product (GDP) and main components (output, expenditure and income) - quarterly data» |
| `industrial-production`, `capital-goods-production` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/sts_inpr_m/default/table?lang=en> | «Production in industry - monthly data» |
| `household-consumption` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/namq_10_fcs/default/table?lang=en> | «Household final consumption expenditure by durability - quarterly data» |
| `unemployment-rate`, `unemployment-rate-men`, `unemployment-rate-women`, `unemployment-rate-under-25` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table?lang=en> | «Unemployment by sex and age - monthly data» |
| `construction-employment-expectations` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/ei_bsbu_m_r2/default/table?lang=en> | «Construction confidence indicator and survey results - monthly data» |
| `consumer-confidence` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/ei_bssi_m_r2/default/table?lang=en> | «Economic sentiment and confidence indicators by sector - monthly data» |
| `capacity-utilisation` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/ei_bsin_q_r2/default/table?lang=en> | «Industry survey results - quarterly data» |
| `household-debt` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/nasq_10_f_bs/default/table?lang=en> | «Financial balance sheets - quarterly data» |
| `household-saving-rate` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/nasq_10_ki/default/table?lang=en> | «Key indicators for sector accounts - quarterly data» |
| `inflation` | Eurostat | <https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_minr/default/table?lang=en> | «Harmonised index of consumer prices (HICP) - ECOICOP ver.2 - indices and rates of change, monthly data» |
| `home-sales` | INE | <https://www.ine.es/jaxiT3/Tabla.htm?t=6150> | Tabla 6150, «Compraventa de viviendas según régimen y estado» |
| `ten-year-bond-yield` | Banco de España | <https://www.bde.es/webbe/es/estadisticas/compartido/datos/pdf/a0210.pdf> | PDF del Boletín Estadístico, cuadro 2.10, columna 10 |
| `household-financing-growth` | Banco de España | <https://www.bde.es/webbe/es/estadisticas/compartido/datos/pdf/a0321.pdf> | PDF del Boletín Estadístico, cuadro 3.21, columna 3 |
| `doubtful-loans-ratio` | Banco de España | <https://www.bde.es/webbe/es/estadisticas/compartido/datos/pdf/a0403.pdf> | PDF del Boletín Estadístico, cuadro 4.3, columna 12 |

- Se comprobó el contenido de cada página el 2026-12-28 (la de `une_rt_m`, el 2026-12-23). El código HTTP no basta: Eurostat responde 200 también a un conjunto de datos que no existe.
- Llevan a la tabla, no a nuestra serie. **No consta que ninguno sea permanente**, tampoco los PDF del Banco de España.
- Los enlaces del Banco de España se abren en ventana nueva, y hay que citarlo también cuando hay cálculos (§9).

## Respuesta de `GET /indicators/{id}/moments`

Compara el último periodo con **todos los anteriores** desde 2000. La pide solo la ficha, para no cargar la portada. Reglas de cálculo: [§7 de la especificación del cuadro](../datos/especificacion-cuadro.md#comparación-con-cualquier-otro-momento). 2026-12-30. **Decide: Pablo.**

Como en la ficha, hay una forma mensual y otra trimestral, que se distinguen por `frequency`. Tienen los mismos campos; solo cambia el formato de los periodos.

| Campo de los momentos | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `id`, `frequency` | texto | No | Los de la ficha |
| `basis` | texto | No | Qué se compara: `"point"`, el dato de cada periodo; `"average"`, la media de los 12 meses que terminan en él. Es el `comparison_basis` de la ficha |
| `unit` | texto | No | Unidad de los valores: la de la ficha |
| `difference_unit` | texto | No | Unidad de `difference`: la de las variaciones del indicador (R4) |
| `level_decimals` | 0, 1 o 2 | No | Decimales de `value`, `minimum` y `maximum` |
| `change_decimals` | 0, 1 o 2 | No | Decimales de `difference` |
| `current` | objeto | No | El último periodo: `period` y `value`. `value` es null si ese periodo está vacío, o si a su media le falta algún mes |
| `minimum`, `maximum` | número | Sí | Los de la medida que se compara, **con el dato actual incluido**: son la escala de las barras. Null si nada tiene valor |
| `highest`, `lowest` | objeto | Sí | El periodo más alto y el más bajo: `period` e `is_current`. Null si ningún periodo anterior tiene valor. Ver «Récords» |
| `moments` | lista de objetos | No | Los periodos anteriores al último, del más antiguo al más reciente y sin saltos. El último no va en la lista |
| `moments[].period` | periodo | No | |
| `moments[].value` | número | Sí | Null si el periodo está vacío o ausente, o si a su media le falta algún mes |
| `moments[].difference` | número | Sí | **De entonces a hoy.** Null si falta cualquiera de los dos valores |

- **Medias:** en `home-sales`, la lista empieza en `"2007-12"`, el primer mes con 12 meses de datos. `minimum` y `maximum` son de las medias, así que no coinciden con `history_minimum` y `history_maximum`, que son de los meses.
- **`difference` se calcula con los valores exactos y se redondea al final,** como en las comparaciones con las crisis: puede no coincidir con la resta de los valores que se ven.
- **Hace un año no siempre es `yearly_change`.** En `home-sales`, aquí se comparan medias y allí, un mes con otro. En `gdp` y `household-consumption`, `yearly_change` es la publicada, y podría diferir en un decimal. En los demás que la llevan, coinciden.
- **Último periodo vacío:** `current.value` y todas las diferencias son null; los momentos conservan su valor. No se retrocede al anterior.
- **Lista vacía:** si la serie tiene un solo periodo o, en `home-sales`, 12 meses o menos. Si hay periodos pero ninguno tiene valor, van en la lista con null. En los dos casos, `highest` y `lowest` son null.
- **Es otra lectura de la base:** si una ingesta termina entre esta petición y la de la ficha, una puede traer un dato más nuevo que la otra. `current` dice con qué dato se ha comparado. Se corrige al recargar.

### Récords

- **Se deciden con los valores tal como se ven,** redondeados a `level_decimals`, no con los exactos. Así la pantalla nunca dice que hoy es el dato más alto junto a otro periodo con la misma cifra.
- **Empates:** si varios periodos anteriores se ven iguales, el más reciente.
- **Dato actual:** es el récord (`is_current` es `true`) solo si su valor visible supera al de todos los anteriores. Si iguala el récord, es el del periodo anterior más reciente.

2026-12-30. **Decide: Pablo.**

## Respuesta de `GET /indicators/{id}/main-series`

La cifra principal de cada indicador ([4.5](../diseno/especificacion-pantallas.md#45-los-15-indicadores-por-bloques)), en todos los periodos desde 2000, para los 18. Es para «Cara a cara». En la compraventa de viviendas, en lugar del dato del mes, la media de 12 meses. 2027-01-01. **Decide: Pablo.**

Como en la ficha, hay una forma mensual y otra trimestral, que se distinguen por `frequency`.

| Campo de la serie | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `id`, `name`, `frequency` | texto | No | Los de la ficha |
| `measure` | texto | No | Qué se mide: `"level"`, el nivel; `"yearly_change"`, la variación anual (R8); `"average"`, la media de los 12 meses que terminan en el periodo |
| `measure_text` | texto | No | La medida, en pocas palabras. Tabla siguiente |
| `unit` | texto | No | Unidad de los valores: la del nivel o, si es la variación anual, la de las variaciones |
| `decimals` | 0, 1 o 2 | No | Decimales de los valores |
| `calculated` | booleano | No | `true` si la variación o la media la calculamos nosotros: lleva asterisco ([P3](../diseno/especificacion-pantallas.md#2-reglas-comunes)) |
| `latest` | objeto | No | El último periodo del nivel: `period`, `value` y `flag`. Es también el último de `series` |
| `latest.flag` | texto | Sí | La de la variación, si es publicada; si no, la del nivel en ese periodo ([P4](../diseno/especificacion-pantallas.md#2-reglas-comunes)). En la media, la de su último mes |
| `series` | lista de objetos | No | `period` y `value`, del más antiguo al más reciente y sin saltos. `value` es null si falta el dato |
| `episodes` | lista de objetos | No | Las tres crisis, como en la ficha |
| `source_name` | texto | No | Nombre de la fuente |

| `id` de la serie | Medida | `measure_text` |
|---|---|---|
| `gdp` | Variación anual | Crecimiento en un año |
| `industrial-production` | Variación anual | Crecimiento en un año |
| `capital-goods-production` | Variación anual | Crecimiento en un año |
| `household-consumption` | Variación anual | Crecimiento en un año |
| `unemployment-rate` | Nivel | Porcentaje de la población activa |
| `construction-employment-expectations` | Nivel | Saldo de respuestas |
| `consumer-confidence` | Nivel | Saldo de respuestas |
| `capacity-utilisation` | Nivel | Porcentaje de la capacidad |
| `household-debt` | Nivel | Porcentaje del PIB |
| `household-financing-growth` | Nivel | Crecimiento en un año |
| `household-saving-rate` | Nivel | Porcentaje de la renta |
| `doubtful-loans-ratio` | Nivel | Porcentaje de los créditos |
| `home-sales` | Media de 12 meses | Media de 12 meses |
| `ten-year-bond-yield` | Nivel | Interés anual |
| `inflation` | Nivel | Variación de los precios en un año |
| `unemployment-rate-men` | Nivel | Porcentaje de la población activa |
| `unemployment-rate-women` | Nivel | Porcentaje de la población activa |
| `unemployment-rate-under-25` | Nivel | Porcentaje de la población activa |

- **El último dato es la cifra principal de la ficha.** En `home-sales`, es `current` de `GET /indicators/{id}/moments`.
- **Medias:** en `home-sales`, la serie empieza en `"2007-12"`. Un mes vacío deja a null las 12 medias en las que entra.
- **Variación publicada:** en `gdp` y `household-consumption` son las cifras de la fuente, no las que saldrían de los niveles. Como en la ficha, si no llega al último periodo del nivel, ese periodo va a null; si llega más lejos, lo que sobra se ignora.
- **Último periodo vacío:** `latest.value` es null. No se retrocede al anterior.

## Respuesta de `GET /front-page`

Dice **qué indicadores salen y con qué textos**, según las reglas [4.1 a 4.4](../diseno/especificacion-pantallas.md#41-qué-indicador-abre) de la especificación de las pantallas. Lleva también las seis preguntas del último año, con su respuesta ([4.7](../diseno/especificacion-pantallas.md#47-preguntas-de-la-portada)). No lleva los datos de los indicadores, que se piden a `GET /indicators/{id}`, salvo el de un año antes de cada pregunta. Solo participan los 15 indicadores del cuadro, no los desgloses del paro. 2026-12-28. **Decide: Pablo.**

| Campo de la portada | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `lead` | objeto | Sí | El indicador que abre (4.1). Null si ningún indicador tiene dato en su último periodo |
| `lead.id` | texto | No | |
| `lead.headline` | texto | No | Titular (4.4) |
| `lead.change` | texto | No | Qué variación acompaña al titular. Ver más abajo. Su valor puede ser null: el titular es entonces el que no lleva variación |
| `unusual` | lista de objetos | No | Lo que se sale de lo normal (4.2): como mucho tres, del más raro al menos raro, sin el que abre |
| `unusual[].id` | texto | No | |
| `unusual[].change` | texto | No | La variación que decide |
| `unusual[].phrase` | texto | No | Frase de rareza de esa variación (4.3) |
| `latest_updates` | lista de objetos | No | Últimas actualizaciones, en el orden de 4.1: como mucho cinco. La primera es `lead` |
| `latest_updates[].id` | texto | No | |
| `latest_updates[].headline` | texto | No | Titular (4.4) |
| `latest_updates[].first_captured_on` | día | No | Día, en hora de Madrid, en que guardamos por primera vez el último periodo del nivel |
| `questions` | lista de objetos | No | Las preguntas, siempre en el orden de 4.7: como mucho seis |
| `questions[].id` | texto | No | |
| `questions[].question` | texto | No | La pregunta |
| `questions[].answer` | texto | No | La respuesta: «Sí», «No», «No, sigue igual», «Igual», «Casi igual» o «Sin dato» |
| `questions[].year_before` | objeto | No | El mismo periodo de un año antes: `period`, en el formato de la serie, y `value`, que es null si falta |

- **`change`** es el nombre del campo de `GET /indicators/{id}` donde está esa variación: `"monthly_change"`, `"quarterly_change"` o `"yearly_change"`.
- **Los textos se muestran tal cual.** El asterisco de las variaciones calculadas no va en ellos: lo dice `calculated`.
- **`year_before.value`** es lo que mira la pregunta: el nivel, con `level_decimals`; en `gdp`, la variación anual publicada de ese periodo, con `change_decimals`. En `gdp`, que sea null no impide responder. 2027-01-01. **Decide: Pablo.**
- **Un indicador que no se puede calcular se omite** (serie sin cargar, o base cero o negativa), también su pregunta, y se anota en el registro del servidor. Los demás salen igual. 2026-12-28. **Decide: Pablo.**
- **Una sola lectura:** toda la respuesta sale de la misma foto de la base (*snapshot*). Las peticiones posteriores a `GET /indicators/{id}` son otras lecturas: si una ingesta termina entre medias, pueden traer un dato más nuevo que el titular. Se corrige al recargar.

## Respuesta de `GET /situation`

Dice, de once indicadores, **si están bien o mal respecto a su historia y si han ido a mejor o a peor en un año**: hoy, justo antes de cada crisis y trimestre a trimestre. Reglas de cálculo, textos y fuentes: [§13 de la especificación del cuadro](../datos/especificacion-cuadro.md#13-bien-o-mal-a-mejor-o-a-peor). 2027-01-01. **Decide: Pablo.**

| Campo de la situación | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `indicators` | lista de objetos | No | Los que se juzgan, en el orden del contrato. Todas las listas `indicators` de la respuesta llevan los mismos, en el mismo orden |
| `not_judged` | lista de objetos | No | `id` y `name` de los cuatro principales que quedan fuera. Es siempre la misma |
| `grades` | lista de objetos | No | La leyenda: `grade`, de 1 (peor) a 6 (mejor), y su `text` |
| `episodes` | lista de objetos | No | Las tres crisis: `label`, `first_quarter` y `last_quarter`, ambos incluidos |
| `today` | objeto | No | El último periodo de cada indicador. Ver «Momentos» |
| `before_crises` | lista de objetos | No | Justo antes de cada crisis, en el orden de `episodes`. Ver «Momentos» |
| `quarters` | lista de objetos | No | Todos los trimestres desde 2000-Q1 hasta el último en el que todos tienen dato. Vacía si no hay ninguno |
| `quarters[].period` | trimestre | No | |
| `quarters[].counts` | objeto | No | Como en los momentos |
| `quarters[].indicators` | lista de objetos | No | Solo `id`, `position` y `grade`. Las series mensuales usan el último mes del trimestre |

Cada elemento de `indicators`, en la raíz de la respuesta:

| Campo del indicador | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `id`, `name`, `frequency` | texto | No | Los de `GET /indicators` |
| `measure` | texto | No | Qué se mide: `"level"`, el nivel, o `"yearly_change"`, la variación anual |
| `unit` | texto | No | Unidad de `value`, que es la de esa medida |
| `decimals` | 0, 1 o 2 | No | Decimales de `value` |
| `calculated` | booleano | No | `true` si la medida es una variación calculada por nosotros: lleva asterisco (R8) |
| `better` | texto | No | Qué es mejor: `"higher"`, más alto; `"lower"`, más bajo; `"closer_to_target"`, más cerca de `target` |
| `target` | número | Sí | Solo en la inflación: 2. En los demás, null |

### Momentos

`today` y cada elemento de `before_crises` tienen los mismos campos, salvo `label`, que solo llevan las crisis:

| Campo del momento | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `label` | texto | No | La etiqueta del episodio. Solo en `before_crises` |
| `headline` | texto | Sí | Titular. El de una crisis es fijo y nunca es null. El de hoy es null si ningún indicador tiene posición o ninguno tiene tendencia |
| `summary` | texto | Sí | Los recuentos, en palabras. Null si ningún indicador tiene posición |
| `counts` | objeto | No | `good`, bien; `bad`, mal; y su total, `with_position`. `better`, a mejor; `worse`, a peor; `same`, casi igual; y su total, `with_trend` |
| `indicators[].id` | texto | No | |
| `indicators[].period` | periodo | No | En el formato de la serie. Puede ser distinto en cada indicador |
| `indicators[].value` | número | Sí | La medida en ese periodo |
| `indicators[].position` | número de 0 a 100 | Sí | Porcentaje de los demás periodos desde 2000 que son peores |
| `indicators[].position_year_before` | número de 0 a 100 | Sí | La posición del mismo periodo un año antes |
| `indicators[].position_change` | número | Sí | De la posición de un año antes a la del periodo |
| `indicators[].is_good` | booleano | Sí | `true`, bien; `false`, mal |
| `indicators[].trend` | texto | Sí | `"better"`, a mejor; `"worse"`, a peor; `"same"`, casi igual |
| `indicators[].grade` | de 1 a 6 | Sí | Grado de la posición |
| `indicators[].grade_text` | texto | Sí | El texto de ese grado en `grades` |

- **Periodo sin dato:** `value`, `position` y todo lo que depende de ella son null, y el indicador no entra en los recuentos. `position_year_before` puede tener valor.
- **Falta el dato de un año antes:** hay posición, bien o mal y grado, pero `position_year_before`, `position_change` y `trend` son null.
- **Todo se decide con los valores exactos** y se redondea al final. `position_change` puede no coincidir con la resta de las dos posiciones que se ven, y la pantalla no debe recalcularla.
- **Hoy y el último trimestre no son lo mismo:** `today` usa el último dato de cada indicador, aunque su trimestre no haya terminado.
- **Un indicador que no se puede calcular se omite** de toda la respuesta (serie sin cargar, o base cero o negativa) y se anota en el registro del servidor. Los demás salen igual.
- **Una sola lectura:** toda la respuesta sale de la misma foto de la base.
- **No lleva banderas.** Si una pantalla llega a mostrar `value`, antes hay que añadir aquí su bandera ([P4](../diseno/especificacion-pantallas.md#2-reglas-comunes)). 2027-01-01. **Decide: Pablo.**

## Banderas

La API envía el código de la fuente tal cual y no inventa ninguno (R7). La pantalla muestra su significado; si no conoce el código, lo muestra sin traducir.

| Fuente | Código | Significado |
|---|---|---|
| Eurostat | `b` | Ruptura de la serie |
| Eurostat | `c` | Confidencial |
| Eurostat | `d` | Definición distinta (ver metadatos) |
| Eurostat | `e` | Estimado |
| Eurostat | `f` | Previsión |
| Eurostat | `n` | No significativo |
| Eurostat | `p` | Provisional |
| Eurostat | `u` | Fiabilidad baja |
| Eurostat | `z` | No aplicable |
| INE | `Provisional` | Provisional. El INE lo escribe con la palabra entera en `TipoDato`; los datos con «Definitivo» llegan con `flag` null |

- Códigos de Eurostat: [Symbols and abbreviations](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tutorial:Symbols_and_abbreviations) (consultado el 2026-12-23; traducción nuestra). Una combinación de varios se trata como un código desconocido.
- **Banco de España:** su API no marca los datos provisionales, así que `flag` es siempre null. No significa que el dato sea definitivo.
- En la producción industrial y en la de bienes de equipo, toda la serie lleva `p` (Q9).

## Errores

El cuerpo es siempre `{"detail": "…"}`: un texto en español, sin detalles internos y sin repetir lo que se envió. Se comprueban en este orden, y se responde con el primero que falla:

| Orden | Código | Cuándo | `detail` |
|---|---|---|---|
| 1 | 405 | Cualquier método que no sea GET, también HEAD y OPTIONS, **aunque el indicador no exista** | `"Operación no permitida."` |
| 2 | 404 | El indicador no existe, **aunque los parámetros también estén mal** | `"Indicador no encontrado."` |
| 3 | 422 | Parámetro desconocido: un nombre mal escrito no se ignora en silencio | `"Parámetro desconocido."` |
| 4 | 422 | `from` o `to` repetido o vacío (`from=`) | `"Parámetro repetido o vacío."` |
| 5 | 422 | Serie mensual: periodo imposible (`2008-13`) o con otro formato (`2008-Q3`) | `"Periodo no válido. Formato esperado: 2008-07."` |
| 5 | 422 | Serie trimestral: periodo imposible (`2008-Q5`) o con otro formato (`2008-07`) | `"Periodo no válido. Formato esperado: 2008-Q3."` |
| 6 | 422 | `from` posterior a `to` | `"El periodo inicial es posterior al final."` |
| 7 | 503 | La base de datos no está disponible, falta por cargar una serie que el indicador necesita, o una variación en % tiene una base cero o negativa | `"Los datos no están disponibles en este momento."` |

- **Serie sin cargar:** no existe en la base, nunca se ha descargado (`last_fetched_at` vacío) o no tiene ningún periodo desde 2000. Vale para la serie del nivel y para las de las variaciones publicadas.
- **405:** lleva la cabecera `Allow: GET`. La respuesta a HEAD no tiene cuerpo, como todas las de ese método. La consulta previa de CORS (*preflight*), que también usa OPTIONS, no cambia: ver «Conexión entre la pantalla y la API». 2026-12-28. **Decide: Pablo.**
- **Base cero o negativa:** esa variación no está definida (R4). Basta con que ocurra en un periodo de la historia para que el indicador responda 503. 2026-12-28. **Decide: Pablo.**
- **Identificador muy largo:** si la petición pasa de unos 64 KB, el servidor (uvicorn) la rechaza con un 400 o corta la conexión antes de que llegue a la API, y no se aplica esta tabla.
- El motivo de un 503 solo se escribe en el registro del servidor, sin contraseñas ni cadenas de conexión.
- `GET /indicators` no admite parámetros: cualquiera da 422, «Parámetro desconocido». Nunca da 503.
- `GET /indicators/{id}/moments` no admite parámetros: cualquiera da 422, «Parámetro desconocido». Lo demás es igual que en la ficha, también el 503 si falta por cargar una serie de variación publicada, aunque aquí no se use. Una diferencia: como las medias de `home-sales` son positivas aunque un mes sea cero, ese mes da 503 en la ficha y no aquí. 2026-12-30. **Decide: Pablo.**
- `GET /indicators/{id}/main-series` sigue las mismas reglas que `/moments`, también en el 503 si falta por cargar una serie de variación publicada que no use. Una base cero o negativa da 503 solo en las dos variaciones que calculamos, `industrial-production` y `capital-goods-production`: un mes de `home-sales` a cero no la impide. 2027-01-01. **Decide: Pablo.**
- `GET /front-page` tampoco admite parámetros. Da 503 si la base no está disponible o si no se puede calcular **ninguno** de los 15 indicadores. Un error inesperado da 500: no se tapa. 2026-12-28. **Decide: Pablo.**
- `GET /situation` sigue las mismas reglas que `GET /front-page`: da 503 si no se puede calcular **ninguno** de sus 11 indicadores. 2027-01-01. **Decide: Pablo.**
- Un año `0000` es un periodo imposible.
- La pantalla se guía por el código HTTP, no por el texto.

## Conexión entre la pantalla y la API

Están en direcciones distintas, y el navegador bloquea la llamada si la API no autoriza a la pantalla ([CORS](https://fastapi.tiangolo.com/tutorial/cors/)).

| Variable | La lee | Contenido | Ejemplo en local |
|---|---|---|---|
| `CORS_ALLOWED_ORIGINS` | API | Orígenes autorizados, separados por comas y sin barra final | `http://localhost:5173` |
| `VITE_API_BASE_URL` | Frontend, [al compilar](https://vite.dev/guide/env-and-mode) | Dirección de la API, sin barra final | `http://127.0.0.1:8000` |

- La API autoriza solo esos orígenes, solo el método GET y sin credenciales. Nunca `*`. Sin la variable, no autoriza ninguno. Un origen con `*` o con barra final se ignora, con un aviso en el registro.
- `VITE_API_BASE_URL` queda visible en la web publicada: no puede contener secretos. Sin ella, la pantalla muestra «datos no disponibles» y la compilación no falla.

## Evolución y versiones

- **Añadir un campo es compatible.** La pantalla ignora los campos que no conoce.
- **Quitar un campo, renombrarlo o cambiar su tipo** exige cambiar este contrato, la API y la pantalla en el mismo pull request.
- **Sin `/v1` en la dirección:** el único cliente es nuestra pantalla y se cambia a la vez que la API. Haría falta versionar cuando haya un cliente que no controlemos (otra persona, una aplicación instalada o una API anunciada como pública) y un cambio incompatible pueda romperlo.
- **Respecto al contrato del paro:** se conservan todos sus campos y reglas; solo se añaden campos. Cambia una cosa en las peticiones: antes un parámetro desconocido se ignoraba, y ahora da 422.
- **Los modelos comprueban lo que envía la API, no lo que acepta la pantalla.** Que rechacen un campo de más no autoriza a la pantalla a hacerlo.

## Ejemplos

Datos **ficticios**: los valores, las banderas y las fechas de actualización y descarga son inventados. El rótulo va en el nombre del fichero porque dentro del JSON sería un campo fuera del contrato. Los nombres, los códigos, los enlaces, los episodios y los textos fijos son los reales.

| Fichero | Qué enseña |
|---|---|
| [`indicator-monthly.fictitious.json`](examples/indicator-monthly.fictitious.json) | Mensual completo: la tasa de paro, con las dos variaciones calculadas |
| [`indicator-quarterly.fictitious.json`](examples/indicator-quarterly.fictitious.json) | Trimestral: el PIB, con las dos variaciones publicadas y su bandera |
| [`indicator-change-not-calculated.fictitious.json`](examples/indicator-change-not-calculated.fictitious.json) | Compraventa de viviendas: `monthly_change` null, historia desde 2007-01 y bandera del INE |
| [`moments-monthly.fictitious.json`](examples/moments-monthly.fictitious.json) | Momentos de la tasa de paro, con los datos del ejemplo mensual |
| [`moments-quarterly.fictitious.json`](examples/moments-quarterly.fictitious.json) | Momentos del PIB, con los datos del ejemplo trimestral |
| [`moments-averages.fictitious.json`](examples/moments-averages.fictitious.json) | Momentos de la compraventa de viviendas: medias de 12 meses, desde 2007-12 |
| [`main-series-monthly.fictitious.json`](examples/main-series-monthly.fictitious.json) | Serie principal de la tasa de paro: el nivel |
| [`main-series-quarterly.fictitious.json`](examples/main-series-quarterly.fictitious.json) | Serie principal del PIB: la variación anual publicada. Las de 2000 van a null, porque el ejemplo no tiene niveles de 1999 |
| [`main-series-averages.fictitious.json`](examples/main-series-averages.fictitious.json) | Serie principal de la compraventa de viviendas: medias de 12 meses, desde 2007-12 |
| [`indicator-list.fictitious.json`](examples/indicator-list.fictitious.json) | La lista de los 18. No lleva ningún dato: todo su contenido es el real |
| [`front-page.fictitious.json`](examples/front-page.fictitious.json) | La portada: el que abre, dos que se salen de lo normal y tres actualizaciones. Solo hay tres indicadores, así que lleva dos preguntas |
| [`front-page-questions.fictitious.json`](examples/front-page-questions.fictitious.json) | La portada con las seis preguntas |
| [`situation.fictitious.json`](examples/situation.fictitious.json) | La situación de los once, con los 107 trimestres. Los titulares de las crisis son los reales y fijos, así que no describen estos datos inventados |
| [`unemployment-rate.fictitious.json`](examples/unemployment-rate.fictitious.json) | La tasa de paro solo con los campos que lee la pantalla actual, con tres banderas |
| [`unemployment-rate-no-data.fictitious.json`](examples/unemployment-rate-no-data.fictitious.json) | Lo mismo, sin dato en 2014-05 y en el último mes, y sin fecha de actualización |

Los dos últimos son del contrato anterior. Se conservan porque los usan las pruebas del frontend y su [vista en local](../../README.md#ejemplos-con-datos-ficticios).

[`test_indicators_contract.py`](../../backend/tests/test_indicators_contract.py) comprueba que cumplen los modelos, que sus cifras cuadran con `analytics` y que coinciden con las tablas de este documento. [`test_indicators_endpoint.py`](../../backend/tests/test_indicators_endpoint.py), [`test_moments_endpoint.py`](../../backend/tests/test_moments_endpoint.py), [`test_main_series_endpoint.py`](../../backend/tests/test_main_series_endpoint.py), [`test_front_page_endpoint.py`](../../backend/tests/test_front_page_endpoint.py) y [`test_situation_endpoint.py`](../../backend/tests/test_situation_endpoint.py) comprueban que la API los devuelve. En el ejemplo del PIB, las variaciones «publicadas» son las que salen de sus propios niveles, para poder comprobarlas.

## Fuera del contrato

Récords de las variaciones, papel de cada indicador (adelantado, coincidente o retrasado) y semáforo.
