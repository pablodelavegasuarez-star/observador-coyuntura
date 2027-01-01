# Especificación del cuadro de coyuntura

- **Estado:** especificación para la ingesta del bloque 3. Recoge decisiones ya tomadas; no añade ni quita ninguna.
- **Origen de las decisiones:**
  - Especificación inicial: sesión de tutor A del bloque 2, 2026-11-24. **Decide: Pablo.**
  - Respuestas a las preguntas Q1-Q11 y N1-N4 (§12): sesión de tutor del 2026-11-24. **Decide: Pablo.**
  - Reglas de cálculo R11 y R12 (§2): bloque 4, 2026-12-23. **Decide: Pablo.**
  - Precisiones de cálculo en R4, R11 (§2), récord (§4) y comparaciones (§7): bloque 4, 2026-12-23. **Decide: Pablo.**
  - Nombres públicos (§1), decimales al mostrar (§2) y redondeo de la diferencia (§7): bloque 5, 2026-12-28. **Decide: Pablo.**
  - Nombres públicos cortos (§1), comparaciones que se muestran (§7) y bandera provisional (Q9): bloque 6, 2026-12-28, en la [especificación de las pantallas](../diseno/especificacion-pantallas.md). **Decide: Pablo.**
  - Nombre de los episodios (§6): bloque 6, 2026-12-30. **Decide: Pablo.**
  - Comparación principal de la compraventa de viviendas y comparación con cualquier otro momento (§7): bloque 6, 2026-12-30. **Decide: Pablo.**
  - Bien o mal, a mejor o a peor (§13): bloque 6, 2027-01-01. **Decide: Pablo.**
- **Fecha de verificación:** 2026-11-24. Todas las consultas de este documento se hicieron ese día salvo que se indique otra fecha.
- **Documento de partida:** [inventario de fuentes](inventario-fuentes.md). Los números `#` son los de su tabla de candidatos.
- **Cómo se verificó:** consultas a las API de Eurostat, INE y Banco de España (datos y metadatos devueltos ese día) y lectura de las fichas metodológicas oficiales citadas en cada caso. Lo que no se pudo verificar se marca como **pendiente**.

Leyenda de ajuste: **NSA** sin ajustar · **SA** desestacionalizada · **CA** corregida de calendario · **SCA** desestacionalizada y corregida de calendario · **TC** tendencia-ciclo.

## Índice

1. [Indicadores y bloques](#1-indicadores-y-bloques)
2. [Reglas generales R1-R12](#2-reglas-generales-r1-r12)
3. [Fichas por indicador](#3-fichas-por-indicador)
4. [Especificación de la tasa de paro](#4-especificación-de-la-tasa-de-paro)
5. [IPCA](#5-ipca)
6. [Episodios de referencia](#6-episodios-de-referencia)
7. [Comparación con antes de cada crisis](#7-comparación-con-antes-de-cada-crisis)
8. [Qué se guarda por serie](#8-qué-se-guarda-por-serie)
9. [Requisitos para el frontend (bloque 6)](#9-requisitos-para-el-frontend-bloque-6)
10. [Bono a 10 años](#10-bono-a-10-años)
11. [Pendientes verificados y abiertos](#11-pendientes-verificados-y-abiertos)
12. [Preguntas y respuestas](#12-preguntas-y-respuestas)
13. [Bien o mal, a mejor o a peor](#13-bien-o-mal-a-mejor-o-a-peor)

## 1. Indicadores y bloques

Quince indicadores en seis bloques. El papel (adelantado, coincidente o retrasado) es el del inventario cuando tiene fuente; las hipótesis de Pablo sin fuente se marcan como **«hipótesis, pendiente de verificar»**.

| Bloque | # | Indicador | Papel | Fuente del papel |
|---|---|---|---|---|
| Actividad | 4 | PIB en volumen | Serie de referencia del ciclo | OCDE (inventario §2.3) |
| Actividad | 5 | Producción industrial | Coincidente | Conference Board; *Handbook*, p. 89 (inventario §2.3) |
| Actividad | 6 | Producción de bienes de equipo | Adelantado | Conference Board (inventario §2.3) |
| Actividad | 25 | Consumo de los hogares (total) | Coincidente | Conference Board; *Handbook*, p. 89 (inventario §2.3) |
| Empleo | 1 | Tasa de paro | Retrasado | *Handbook*, p. 77 (inventario §2.3) |
| Empleo | 16 | Expectativas de empleo en la construcción | Adelantado | OCDE, componente del CLI (inventario §2.3) |
| Confianza | 11 | Confianza del consumidor | Adelantado | OCDE, componente del CLI (inventario §2.3) |
| Confianza | 15 | Utilización de la capacidad productiva | Adelantado | OCDE, componente del CLI (inventario §2.3) |
| Hogares y crédito | 17 | Deuda de los hogares (% del PIB) | Retrasado | Hipótesis, pendiente de verificar |
| Hogares y crédito | 20 | Deuda de los hogares (financiación del BdE, tasa interanual) | Retrasado | Hipótesis, pendiente de verificar |
| Hogares y crédito | 26 | Tasa de ahorro de los hogares | Coincidente | Hipótesis, pendiente de verificar |
| Hogares y crédito | 22 | Ratio de créditos dudosos | Retrasado | Hipótesis, pendiente de verificar |
| Vivienda | 29 | Compraventa de viviendas | Sin clasificar | El inventario no tiene fuente |
| Mercados y precios | 19 | Rendimiento del bono a 10 años | Adelantado (invertido) | Conference Board, «Long Term Government Bond Yield (inverted)» (§10) |
| Mercados y precios | 30 | IPCA | Sin clasificar | El inventario no tiene fuente |

La deuda de los hogares se sigue con dos medidas: el saldo en % del PIB (#17) y la financiación que publica el Banco de España (#20).

### Nombres públicos y orden

Son los que ve el usuario, en este orden. 2026-12-28. **Decide: Pablo.** Los identificadores de la API están en su [contrato](../api/contrato-indicadores.md).

Siete se acortaron en el bloque 6 ([nombres públicos](../diseno/especificacion-pantallas.md#nombres-públicos)). 2026-12-28. **Decide: Pablo.** Las fichas (§3) mantienen el nombre técnico.

| Bloque | Nombres públicos |
|---|---|
| Actividad | PIB (#4) · Producción industrial (#5) · Bienes de equipo (#6) · Consumo de los hogares (#25) |
| Empleo | Tasa de paro (#1) · Empleo previsto en la construcción (#16) |
| Confianza | Confianza del consumidor (#11) · Uso de la capacidad productiva (#15) |
| Hogares y crédito | Deuda de los hogares (#17) · Financiación a los hogares (#20) · Tasa de ahorro (#26) · Créditos dudosos (#22) |
| Vivienda | Compraventa de viviendas (#29) |
| Mercados y precios | Bono a 10 años (#19) · Inflación (#30) |
| Desgloses de la tasa de paro (bloque Empleo) | Tasa de paro de hombres · Tasa de paro de mujeres · Tasa de paro de menores de 25 años |

Los desgloses no cuentan como indicadores: el cuadro sigue teniendo quince.

## 2. Reglas generales R1-R12

| Regla | Contenido |
|---|---|
| **R1. Ajuste** | SCA si existe; si no, SA; si no, NSA. |
| **R2. Serie NSA** | Solo variación interanual. Se aplica al pie de la letra en la versión 1, también al bono, los dudosos, la financiación y la deuda en % del PIB: que la fuente no ajuste no prueba que no haya estacionalidad. Revisable más adelante (Q2). |
| **R3. Variaciones** | Interanual + mensual (series mensuales) o intertrimestral (series trimestrales), salvo R2. |
| **R4. Unidad de la variación** | Tasas, ratios y saldos de encuesta: en puntos porcentuales (p. p.) o puntos. Índices y niveles: en %. **Base cero o negativa:** una variación en % sobre una base cero o negativa no está definida y se rechaza con un error; no se devuelve «sin dato». 2026-12-23. **Decide: Pablo.** |
| **R5. Historia** | Se muestra desde 2000-01 / 2000T1. Si la serie empieza después, desde su inicio, y se marca en el cuadro. Para las variaciones que calculamos nosotros se descargan también los 12 meses (o 4 trimestres) anteriores a 2000 (Q8). |
| **R6. Frecuencias mezcladas** | Cada serie en su frecuencia nativa, sin agregar ni interpolar; cada dato muestra su periodo. El percentil histórico de cada serie se calcula sobre sus propios periodos, **sobre el nivel y sobre cada variación que tenga la serie** (Q6). |
| **R7. Revisiones** | Se sobrescribe; se guardan la fecha de captura y la fecha de revisión. Si la fuente marca un dato como estimación o provisional, se guarda y se muestra esa bandera; si no lo marca, no se inventa. |
| **R8. Variación publicada o calculada** | Si la fuente publica la variación ya calculada, se toma la publicada. Si no, se calcula y se marca como dato calculado (asterisco + metodología). Vale para todas las series; sustituye a la regla que solo valía para el IPCA (Q5). |
| **R9. Lo que se guarda de cada respuesta** | Se guarda toda la historia que devuelve la fuente. **Valores ausentes:** un `null` en `value`, o un periodo con bandera en `status` pero sin valor (el «:» de Eurostat), se guarda como fila con el valor vacío y su bandera, si la trae; un periodo sin valor y sin bandera no genera fila (por ejemplo, los meses anteriores al inicio de la serie). **Periodos que desaparecen:** si un periodo guardado ya no está en la respuesta, se borra, pero solo si la respuesta de esa serie ha pasado entera la validación estructural; cada periodo borrado se escribe en el registro de la ejecución. Por eso la ingesta **nunca usa filtros de tiempo** (`sinceTimePeriod`, `untilTimePeriod`, `lastTimePeriod` ni similares): una respuesta recortada borraría el resto de la historia. Cómo marca Eurostat el «:» en JSON-stat no está documentado ni aparece en las respuestas de `une_rt_m` del 2026-12-14; la regla cubre las dos formas que permite el formato ([JSON-stat 2.0](https://json-stat.org/full/)). 2026-12-14. **Decide: Pablo.** **Sin límite a los borrados ni a las revisiones masivas:** el observador refleja lo que publica la fuente, no lo corrige. Riesgo aceptado: una respuesta bien formada pero incompleta o con valores erróneos se guardaría con la ejecución en verde. Los valores se corrigen cuando la fuente vuelve a responder bien, pero las fechas de captura o de revisión de los periodos afectados no se recuperan. Queda a la vista en el registro (periodos borrados y revisados). 2026-12-23. **Decide: Pablo.** **INE (API Tempus3):** sin parámetros, `DATOS_SERIE` responde HTTP 404, así que la ingesta pide siempre `date=19000101:&det=2`. **No es un filtro que recorte:** empieza antes de cualquier dato del INE y no tiene fecha final. La forma abierta `date=aaaammdd:` está documentada con un ejemplo ([API del INE](https://www.ine.es/dyngs/DAB/index.htm?cid=1100), `date=20240101:`). Con ETDP1826 devuelve lo mismo que `date=19000101:20991231` y que `nult=600`: 238 meses, de 2007-01 a 2026-10 (2026-12-23). La fecha está fijada en el código y el catálogo no puede cambiarla. Nunca se usa `nult` (los n últimos periodos), que recortaría una serie bastante larga. **Valores ausentes en el INE:** un `Valor` null se guarda como fila con el valor vacío y su bandera, si la trae (por ejemplo, `Provisional`); una fila sin la clave `Valor` rechaza la serie por estructura; un dato con `Secreto` verdadero rechaza la serie entera. El INE no documenta `Secreto` ni cómo marca un dato ausente, y en ETDP1826 no aparece ninguno de los dos casos (2026-12-23). **Decide: Pablo.** **Banco de España (API `listaSeries`):** se pide siempre con `rango=MAX` («toda la serie»), fijo en el código; el catálogo no puede cambiarlo. Es necesario porque sin `rango` la API devuelve solo los últimos 30 meses en una serie mensual ([API del BdE](https://www.bde.es/webbe/es/estadisticas/recursos/api-estadisticas-bde.html)), y el resto de la historia se borraría. Además, la ingesta rechaza la respuesta si `fechaInicio` y `fechaFin`, los límites de la serie completa, no son el primer y el último periodo recibidos. Comprobado el 2026-12-23 con `D_G2B1I0ZP` y `rango=30M`: llegan 31 meses, desde 2024-05, y `fechaInicio` sigue siendo 1991-11. Detecta un recorte por el principio o por el final; no detecta un mes que falte en medio, ni un recorte del propio BdE que cambie también esos campos. **Valores ausentes en el BdE:** llegan como `null`, con su fecha, y se guardan como fila vacía. No está documentado y no ocurre en las tres series del cuadro; se vio en `D_G2B1F0ZN` (1987-10). 2026-12-23. **Decide: Pablo.** |
| **R10. Sin control de valores plausibles** | La ingesta no comprueba rangos ni valores «razonables»: se fía de la fuente. Solo valida la estructura de la respuesta (serie pedida, dimensiones del catálogo, periodos sin ambigüedad ni repetidos, valores numéricos o vacíos). 2026-12-14. **Decide: Pablo.** |
| **R11. Percentil** | Porcentaje de los **demás** periodos, desde 2000 (R5), con un valor **estrictamente menor** que el actual. El actual no cuenta. El máximo sin empates da 100 y el mínimo, 0. Los periodos sin dato quedan fuera de «los demás». El percentil es «sin dato» si falta el valor actual o si no queda ningún otro periodo con dato. Ejemplo con valores ficticios: actual 12; los demás, 8, 10, 12, 15 y uno sin dato. De los 4 con dato, 2 son menores que 12: percentil 50. 2026-12-23. **Decide: Pablo.** **Valor actual:** el del último periodo de la serie. Si ese periodo existe pero está vacío, el valor actual es «sin dato»; no se retrocede al anterior. 2026-12-23. **Decide: Pablo.** |
| **R12. Falta el dato de comparación** | Si falta el dato con el que se compara una variación (el del mes o trimestre anterior, o el de un año antes), el resultado es «sin dato». Nunca se usa el periodo más cercano. 2026-12-23. **Decide: Pablo.** |

**Prioridad entre R2 y R8 (N3):** manda R2. Si la fuente publica una variación que R2 excluye, no se usa. El caso que hay hoy es el IPCA: Eurostat publica su tasa mensual (`RCH_M`), y no se usa. Se explica en la página de metodología (§9).

Cómo marca cada fuente los datos provisionales (verificado en las respuestas de las API del 2026-11-24):

- **Eurostat:** bandera por observación (`p` provisional, `e` estimado, `d` definición distinta, `b` ruptura…).
- **INE:** cada dato trae `TipoDato` «Provisional» o «Definitivo».
- **Banco de España:** la API no trae marca de provisionalidad (inventario §2.2).

Qué variaciones publica cada fuente con el ajuste elegido (consultas a las API del 2026-11-24; base de R8):

| Serie | Publicada por la fuente | Calculada por nosotros (marcada) |
|---|---|---|
| #4 PIB, #25 consumo | Intertrimestral (`CLV_PCH_PRE`) e interanual (`CLV_PCH_SM`), ambas en SCA | — |
| #5 producción industrial, #6 bienes de equipo | Mensual (`PCH_PRE`) en SCA | Interanual sobre el índice SCA: Eurostat solo publica `PCH_SM` en CA y NSA (N4) |
| #1 paro, #11, #15, #16 encuestas, #17 deuda, #26 ahorro | Ninguna | Todas las de R3 o R2 |
| #29 compraventas | Ninguna: en la API del INE, la tabla 6150 solo tiene series de «Número»; las tablas 6155 y 49280 son anuales | Interanual |
| #19 bono | Ninguna | Interanual |
| #20 financiación, #30 IPCA | La tasa interanual (es la serie que se muestra) | Diferencia en p. p. de la tasa frente al mes anterior |

### Decimales al mostrar

Se calcula siempre con el valor exacto y se redondea al final, solo para mostrar. 2026-12-28. **Decide: Pablo.**

| Indicador | Nivel | Variaciones |
|---|---|---|
| Compraventa de viviendas (#29) | 0 | 1 |
| PIB (#4) y consumo de los hogares (#25) | 0 | 1 |
| Bono a 10 años (#19) | 2 | 2 |
| Los demás | 1 | 1 |

Todos los percentiles llevan 1. En las comparaciones (§7), la referencia y el valor actual llevan los decimales del nivel, y la diferencia, los de la variación.

## 3. Fichas por indicador

Las variaciones y percentiles se aplican sobre la serie con el ajuste elegido por R1. «Calculada» significa calculada por nosotros y marcada (R8).

### Actividad

#### #4 · PIB en volumen

| Campo | Valor |
|---|---|
| Bloque | Actividad |
| Papel y fuente | Serie de referencia del ciclo · OCDE (inventario §2.3) |
| Fuente | Eurostat (a partir de la contabilidad nacional trimestral del INE) |
| Dataset | `namq_10_gdp` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/namq_10_gdp_esms.htm> |
| Código y dimensiones | Nivel: `freq=Q`, `unit=CLV20_MEUR`, `s_adj=SCA`, `na_item=B1GQ`, `geo=ES` → `Q.CLV20_MEUR.SCA.B1GQ.ES`. Variaciones publicadas: `unit=CLV_PCH_PRE` (desde 1995T2) y `unit=CLV_PCH_SM` (desde 1996T1), mismas dimensiones |
| Frecuencia | Trimestral |
| Unidad | Millones de euros, volúmenes encadenados (referencia 2020) |
| Ajuste aplicado | SCA (R1) |
| Transformaciones | Variación interanual e intertrimestral (R3), publicadas (R8). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | % (nivel, R4) |
| Inicio de la historia | 2000T1 (la serie empieza en 1995T1) |
| Avisos | Bandera `p` (provisional) desde 2024T1 hasta 2026T3, también en las variaciones. Para España, con `CLV20_MEUR`, la API solo devuelve NSA y SCA; el inventario indicaba también SA y CA |

#### #5 · Producción industrial

| Campo | Valor |
|---|---|
| Bloque | Actividad |
| Papel y fuente | Coincidente · Conference Board y *Handbook*, p. 89 (inventario §2.3) |
| Fuente | Eurostat (a partir del IPI del INE) |
| Dataset | `sts_inpr_m` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/sts_esms.htm> |
| Código y dimensiones | Nivel: `freq=M`, `indic_bt=PRD`, `nace_r2=B-D`, `s_adj=SCA`, `unit=I21`, `geo=ES` → `M.PRD.B-D.SCA.I21.ES`. Variación mensual publicada: `unit=PCH_PRE` (desde 1992-02) |
| Frecuencia | Mensual |
| Unidad | Índice, 2021 = 100 |
| Ajuste aplicado | SCA (R1). Disponibles: NSA (desde 1975-01), CA y SCA (desde 1992-01) |
| Transformaciones | Variación mensual publicada (`PCH_PRE`, R8). Variación interanual calculada sobre el índice SCA y marcada: Eurostat solo la publica en CA y NSA (N4). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | % (índice, R4) |
| Inicio de la historia | 2000-01 (la serie SCA empieza en 1992-01) |
| Avisos | **Toda la serie SCA lleva la bandera `p`** (1992-01 a 2026-09), porque se reestima con cada actualización del ajuste estacional. La bandera se guarda siempre (R7) y se muestra como `(p)` junto a la cifra afectada del último periodo ([P4](../diseno/especificacion-pantallas.md#2-reglas-comunes)); la página de metodología lo explica una vez (Q9). Ruptura futura anunciada por el INE con CNAE-2025 (inventario #5) |

#### #6 · Producción de bienes de equipo

| Campo | Valor |
|---|---|
| Bloque | Actividad |
| Papel y fuente | Adelantado · Conference Board, «Capital Equipment Component of Industrial Production» (LEI de España; componente confirmado en <https://www.conference-board.org/topics/business-cycle-indicators/spain>, 2026-11-24) |
| Fuente | Eurostat (a partir del IPI del INE) |
| Dataset | `sts_inpr_m` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/sts_esms.htm> |
| Código y dimensiones | Nivel: `freq=M`, `indic_bt=PRD`, `nace_r2=MIG_CAG`, `s_adj=SCA`, `unit=I21`, `geo=ES` → `M.PRD.MIG_CAG.SCA.I21.ES`. Variación mensual publicada: `unit=PCH_PRE` (desde 1992-02) |
| Frecuencia | Mensual |
| Unidad | Índice, 2021 = 100 |
| Ajuste aplicado | SCA (R1). Disponibles: NSA, CA y SCA |
| Transformaciones | Como #5: mensual publicada; interanual calculada sobre el índice SCA y marcada (N4). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | % (índice, R4) |
| Inicio de la historia | 2000-01 (la serie SCA empieza en 1992-01) |
| Avisos | Como #5: toda la serie SCA lleva la bandera `p` (Q9) |

#### #25 · Consumo de los hogares (total)

| Campo | Valor |
|---|---|
| Bloque | Actividad |
| Papel y fuente | Coincidente · Conference Board («Final Consumption Expenditure», CEI de España) y *Handbook*, p. 89 (inventario §2.3) |
| Fuente | Eurostat (a partir de la contabilidad nacional trimestral del INE) |
| Dataset | `namq_10_fcs` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/namq_10_gdp_esms.htm> (la API remite a esta ficha) |
| Código y dimensiones | Nivel: `freq=Q`, `unit=CLV20_MEUR`, `s_adj=SCA`, `na_item=P31_S14`, `geo=ES` → `Q.CLV20_MEUR.SCA.P31_S14.ES`. Variaciones publicadas: `unit=CLV_PCH_PRE` (desde 1995T2) y `unit=CLV_PCH_SM` (desde 1996T1). Solo el total; los bienes duraderos (`P311_S14`) no entran (Q4) |
| Frecuencia | Trimestral |
| Unidad | Millones de euros, volúmenes encadenados (referencia 2020) |
| Ajuste aplicado | SCA (R1). Para España con `CLV20_MEUR` la API devuelve NSA y SCA |
| Transformaciones | Variación interanual e intertrimestral (R3), publicadas (R8). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | % (nivel, R4) |
| Inicio de la historia | 2000T1 (la serie empieza en 1995T1) |
| Avisos | Bandera `p` desde 2024T1, también en las variaciones |

### Empleo

#### #1 · Tasa de paro

Especificación cerrada en §4. Resumen:

| Campo | Valor |
|---|---|
| Bloque | Empleo |
| Papel y fuente | Retrasado · *Handbook on Cyclical Composite Indicators*, p. 77 (inventario §2.3) |
| Fuente | Eurostat |
| Dataset | `une_rt_m` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/une_rt_m_esms.htm> |
| Código y dimensiones | Cabecera `M.SA.TOTAL.PC_ACT.T.ES` (`freq`, `s_adj`, `age`, `unit`, `sex`, `geo`). Además: `sex=M` y `sex=F` con `age=TOTAL`; `age=Y_LT25` con `sex=T` |
| Frecuencia | Mensual |
| Unidad | % de la población activa (`PC_ACT`) |
| Ajuste aplicado | SA para todo (especificación de §4; no existe SCA ni CA: ajustes disponibles NSA, SA y TC) |
| Transformaciones | Variación mensual e interanual, calculadas y marcadas (R8: Eurostat no las publica); percentiles del nivel y de las dos variaciones; récords (§4) |
| Unidad de la variación | p. p. |
| Inicio de la historia | 2000-01 (todas las combinaciones empiezan en 1986-04) |
| Avisos | Los últimos meses son estimaciones provisionales de Eurostat, pero **no llevan bandera** (§4, punto a). Única bandera en la serie: `d` en 1995-12, fuera del periodo |

#### #16 · Expectativas de empleo en la construcción

| Campo | Valor |
|---|---|
| Bloque | Empleo |
| Papel y fuente | Adelantado · OCDE, componente del CLI de España («Construction survey – employment: future tendency sa») (inventario §2.3) |
| Fuente | Eurostat (encuestas armonizadas de la Comisión Europea) |
| Dataset | `ei_bsbu_m_r2` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/ei_bcs_esms.htm> |
| Código y dimensiones | `freq=M`, `indic=BS-CEME-BAL`, `s_adj=SA`, `geo=ES` → `M.BS-CEME-BAL.SA.ES` |
| Frecuencia | Mensual |
| Unidad | Saldo de respuestas |
| Ajuste aplicado | SA (R1; no existe SCA). Disponibles: NSA y SA |
| Transformaciones | Variación interanual y mensual (R3), calculadas y marcadas (R8: el dataset no tiene dimensión de unidad ni variaciones publicadas). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | Puntos (saldo de encuesta, R4) |
| Inicio de la historia | 2000-01 (la serie empieza en 1989-01) |
| Avisos | Sin banderas. Licencia de las encuestas difundidas por Eurostat: pendiente P3 del inventario |

### Confianza

#### #11 · Confianza del consumidor

| Campo | Valor |
|---|---|
| Bloque | Confianza |
| Papel y fuente | Adelantado · OCDE, componente del CLI de España («Consumer survey – confidence indicator sa») (inventario §2.3) |
| Fuente | Eurostat (encuestas armonizadas de la Comisión Europea) |
| Dataset | `ei_bssi_m_r2` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/ei_bcs_esms.htm> |
| Código y dimensiones | `freq=M`, `indic=BS-CSMCI-BAL`, `s_adj=SA`, `geo=ES` → `M.BS-CSMCI-BAL.SA.ES` |
| Frecuencia | Mensual |
| Unidad | Saldo de respuestas |
| Ajuste aplicado | SA (R1; no existe SCA). Disponibles: NSA y SA |
| Transformaciones | Variación interanual y mensual (R3), calculadas y marcadas (R8). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | Puntos (saldo de encuesta, R4) |
| Inicio de la historia | 2000-01 (la serie empieza en 1986-06) |
| Avisos | **Serie restaurada por la Comisión** (P2, §11): los meses 2024-10 a 2025-04 son estimaciones econométricas y la historia anterior se ajustó en nivel al nuevo proveedor. Eurostat no los marca con bandera; por R7 no se inventa, y se explica en la página de metodología (Q10, §9). Licencia: pendiente P3 del inventario |

#### #15 · Utilización de la capacidad productiva

| Campo | Valor |
|---|---|
| Bloque | Confianza |
| Papel y fuente | Adelantado · OCDE, componente del CLI de España («Manufacturing survey – rate of capacity utilization sa») (inventario §2.3) |
| Fuente | Eurostat (encuesta industrial armonizada de la Comisión Europea) |
| Dataset | `ei_bsin_q_r2` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/ei_bcs_esms.htm> |
| Código y dimensiones | `freq=Q`, `indic=BS-ICU-PC`, `s_adj=SA`, `geo=ES` → `Q.BS-ICU-PC.SA.ES` |
| Frecuencia | Trimestral (la encuesta se hace en el primer mes de cada trimestre; inventario #15) |
| Unidad | % de la capacidad («Current level of capacity utilization (%)») |
| Ajuste aplicado | SA (R1; no existe SCA). Disponibles: NSA y SA |
| Transformaciones | Variación interanual e intertrimestral (R3), calculadas y marcadas (R8). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | p. p. (tasa, R4) |
| Inicio de la historia | 2000T1 (la serie empieza en 1987T2) |
| Avisos | Sin banderas. Último dato 2026T4 (la encuesta se adelanta al trimestre) |

### Hogares y crédito

#### #17 · Deuda de los hogares (% del PIB)

| Campo | Valor |
|---|---|
| Bloque | Hogares y crédito |
| Papel y fuente | Retrasado · **hipótesis, pendiente de verificar** |
| Fuente | Eurostat |
| Dataset | `nasq_10_f_bs` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/nasq_10_f_esms.htm> |
| Código y dimensiones | `freq=Q`, `unit=PC_GDP`, `sector=S14_S15`, `finpos=LIAB`, `na_item=F4`, `geo=ES` → `Q.PC_GDP.S14_S15.LIAB.F4.ES` |
| Frecuencia | Trimestral |
| Unidad | % del PIB (pasivos en préstamos de hogares e ISFLSH) |
| Ajuste aplicado | NSA (R1): el dataset no tiene dimensión de ajuste estacional |
| Transformaciones | Solo variación interanual (R2, aplicada al pie de la letra: Q2), calculada y marcada (R8). Percentil del nivel y de la variación (R6) |
| Unidad de la variación | p. p. (ratio, R4) |
| Inicio de la historia | 2000T1 (la serie empieza en 1999T1) |
| Avisos | Bandera `p` desde 2024T1 hasta 2026T2 |

#### #20 · Deuda de los hogares (financiación del Banco de España, tasa interanual)

| Campo | Valor |
|---|---|
| Bloque | Hogares y crédito |
| Papel y fuente | Retrasado · **hipótesis, pendiente de verificar** |
| Fuente | Banco de España, Boletín Estadístico, capítulo 3 (indicadores de liquidez y financiación, SEC 2010) |
| Dataset | API del BdE `listaSeries`, con `rango=MAX` (toda la historia, R9); catálogo `catalogo_be.csv`, fichero `BE0321.csv` |
| Código y dimensiones | `BE_3_21.3` (API `DCF_M.N.ES.W0.S1M.S1.N.L.LE.FD.T._Z.XDC._T.M.V.TVA._T`): «Financiación. Hogares e ISFLSH. Total financiación. Saldo. Tasa de crecimiento interanual». Hogares e ISFLSH, pasivos, total financiación (F3 + F4), saldo a final de periodo, sin consolidar, transformación «Tasa de variación anual» (Q3) |
| Frecuencia | Mensual |
| Unidad | % (tasa de crecimiento interanual publicada por el BdE) |
| Ajuste aplicado | NSA (R1): la fuente indica «Sin ajuste de estacionalidad» |
| Transformaciones | Se trata como el IPCA (N1): el dato que se muestra es la tasa interanual publicada; su variación es la diferencia en p. p. frente a la tasa del mes anterior, calculada y marcada (R8). Percentil de la tasa y de su variación (N2). La comparación con antes de cada crisis se hace sobre la tasa (§7) |
| Unidad de la variación | p. p. |
| Inicio de la historia | 2000-01 (la tasa empieza en 1995-12; el 2026-12-23, último dato 2026-10, 371 observaciones) |
| Avisos | **Pendiente V6:** no se ha verificado si el BdE calcula la tasa con saldos o con flujos. Sin marca de provisionalidad (la API no la trae). Licencia: citar al BdE como fuente también cuando hay cálculos (§9) |

#### #26 · Tasa de ahorro de los hogares

| Campo | Valor |
|---|---|
| Bloque | Hogares y crédito |
| Papel y fuente | Coincidente · **hipótesis, pendiente de verificar** |
| Fuente | Eurostat |
| Dataset | `nasq_10_ki` · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/nasq_10_nf_tr_esms.htm> (la API remite a esta ficha) |
| Código y dimensiones | `freq=Q`, `unit=PC`, `s_adj=SCA`, `na_item=SRG_S14_S15`, `sector=S14_S15`, `geo=ES` → `Q.PC.SCA.SRG_S14_S15.S14_S15.ES` |
| Frecuencia | Trimestral |
| Unidad | % de la renta disponible bruta (B8G / (B6G + D8Net) × 100) |
| Ajuste aplicado | SCA (R1). Disponibles: NSA y SCA |
| Transformaciones | Variación interanual e intertrimestral (R3), calculadas y marcadas (R8: la única unidad publicada es `PC`). Percentil del nivel y de las dos variaciones (R6) |
| Unidad de la variación | p. p. (tasa, R4) |
| Inicio de la historia | 2000T1 (la serie empieza en 1999T1) |
| Avisos | Sin banderas |

#### #22 · Ratio de créditos dudosos

| Campo | Valor |
|---|---|
| Bloque | Hogares y crédito |
| Papel y fuente | Retrasado · **hipótesis, pendiente de verificar** |
| Fuente | Banco de España, Boletín Estadístico, capítulo 4 |
| Dataset | API del BdE `listaSeries`, con `rango=MAX` (toda la historia, R9); catálogo, fichero `BE0403.csv` |
| Código y dimensiones | `BE_4_3.12` (API `D_BEEA2020`) |
| Frecuencia | Mensual |
| Unidad | % (la API y su ficha dicen «Porcentaje»; el catálogo CSV dice «Euros», incoherencia ya anotada en el inventario) |
| Ajuste aplicado | NSA (R1): serie sin ajuste |
| Transformaciones | Solo variación interanual (R2, al pie de la letra: Q2), calculada y marcada (R8). Percentil del nivel y de la variación (R6) |
| Unidad de la variación | p. p. (ratio, R4) |
| Inicio de la historia | 2000-01 (la serie empieza en 1980-12; el 2026-12-23, último dato 2026-09, 550 observaciones) |
| Avisos | Cobertura: hogares y empresas juntos (decisión del inventario #22). ⚠️ La descripción de la API («Instituciones financieras. Monetarias. Total créditos dudosos al sector privado residente») no coincide con la del catálogo («Entidades de crédito y EFC… a otros sectores residentes»): pendiente V3 (§11). Último dato: 2026-09 |

### Vivienda

#### #29 · Compraventa de viviendas

| Campo | Valor |
|---|---|
| Bloque | Vivienda |
| Papel y fuente | Sin clasificar (el inventario no tiene fuente) |
| Fuente | INE, Estadística de Transmisiones de Derechos de la Propiedad (ETDP), tabla 6150 · metodología: <https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736171438&menu=metodologia&idp=1254735576606> |
| Dataset | API Tempus3 del INE: `DATOS_SERIE/ETDP1826?date=19000101:&det=2` (toda la historia, R9). Fecha de última actualización: tabla 6150 en `TABLAS_OPERACION/ETDP` (§8) |
| Código y dimensiones | `ETDP1826`: «Total Nacional. General. Compraventa. Número» |
| Frecuencia | Mensual |
| Unidad | Número de viviendas |
| Ajuste aplicado | NSA (R1): solo existe la serie original |
| Transformaciones | Solo variación interanual (R2), calculada y marcada (R8: el INE no la publica en la API). Percentil del nivel y de la variación (R6) |
| Unidad de la variación | % (nivel, R4) |
| Inicio de la historia | ⚠️ **2007-01**, se marca en el cuadro (R5). La primera variación interanual es la de 2008-01 |
| Avisos | Cada dato lleva `TipoDato` «Provisional» o «Definitivo»: en la consulta del 2026-11-24, provisionales 2026-01 a 2026-09; en la del 2026-12-23, 2026-01 a 2026-10. Por R7, «Provisional» se guarda como bandera, con ese mismo texto; «Definitivo» se guarda sin bandera; cualquier otro valor rechaza la serie. **El periodo sale de `Anyo` y `Periodo`, no de `Fecha`:** `Fecha` es la medianoche de Madrid (por ejemplo, `2007-01-01T00:00:00+01:00`) y, leída en UTC, cae en el mes anterior. El INE no documenta su zona horaria (comprobado el 2026-12-23). Compraventas sin desestacionalizar (decisión del inventario #29). Licencia del INE: citar la fuente y la fecha de la última actualización (§8) |

### Mercados y precios

#### #19 · Rendimiento del bono a 10 años

| Campo | Valor |
|---|---|
| Bloque | Mercados y precios |
| Papel y fuente | Adelantado (invertido) · Conference Board, «Long Term Government Bond Yield (inverted)» (Q11, §10) |
| Fuente | Banco de España, Boletín Estadístico, capítulo 2 (Q11) |
| Dataset | API del BdE `listaSeries`, con `rango=MAX` (toda la historia, R9); catálogo, fichero `BE0210.csv` |
| Código y dimensiones | `BE_2_10.10` (API `D_G2B1I0ZP`): «Tipos de interés. Mercado secundario de valores. Bonos y obligaciones del Estado. A 10 años (criterio de convergencia). Operaciones simples al contado». Descripción de la API: deuda pública anotada, operaciones a vencimiento, total de entidades excepto el Banco de España, plazo entre 9,5 y 10,5 años, «tipo de rendimiento medio (media simple)» |
| Frecuencia | Mensual |
| Unidad | % («Porcentaje», 3 decimales) |
| Ajuste aplicado | NSA (R1): la API no indica ajuste estacional ni existe otra versión |
| Transformaciones | Solo variación interanual (R2, al pie de la letra: Q2), calculada y marcada (R8). Percentil del nivel y de la variación (R6) |
| Unidad de la variación | p. p. (tasa, R4) |
| Inicio de la historia | 2000-01 (la serie empieza en 1991-11; último dato 2026-10, 420 observaciones; el 2026-12-23, 2026-11 y 421) |
| Avisos | **Pendiente V5:** consultar la metodología del BdE para esta serie. El catálogo clasifica la serie como tipo de variable «SUMA», incoherente con una media; la API no trae el campo «Fuente» que sí traen las series del capítulo 3. Licencia: aviso legal del BdE (§9, §10). La página de metodología explica el comportamiento del bono en 2011-2012 (§9) |

#### #30 · IPCA

Especificación en §5. Resumen:

| Campo | Valor |
|---|---|
| Bloque | Mercados y precios |
| Papel y fuente | Sin clasificar (el inventario no tiene fuente) |
| Fuente | Eurostat (a partir del IPCA del INE) |
| Dataset | `prc_hicp_minr` (ECOICOP versión 2) · ESMS: <https://ec.europa.eu/eurostat/cache/metadata/en/prc_hicp_esms.htm> |
| Código y dimensiones | `freq=M`, `unit=RCH_A` (tasa de variación anual), `coicop18=TOTAL`, `geo=ES` → `M.RCH_A.TOTAL.ES` |
| Frecuencia | Mensual |
| Unidad | % (tasa interanual publicada por la fuente) |
| Ajuste aplicado | NSA (R1): el dataset no tiene dimensión de ajuste estacional |
| Transformaciones | Se muestra como inflación: la tasa interanual publicada (R8). Variación: diferencia en p. p. frente a la tasa del mes anterior, calculada y marcada (R8). Percentil de la tasa y de su variación (N2). La tasa mensual publicada (`RCH_M`) no se usa (R2, N3) |
| Unidad de la variación | p. p. |
| Inicio de la historia | 2000-01 (la tasa empieza en 1997-01) |
| Avisos | Sin banderas. El índice general no cambia con la ECOICOP v2 (P11, §11) |

## 4. Especificación de la tasa de paro

Especificación cerrada (opción A para el hito): serie mensual de Eurostat `une_rt_m`.

| Campo | Decisión |
|---|---|
| Fuente | Eurostat `une_rt_m`; serie de cabecera `M.SA.TOTAL.PC_ACT.T.ES` |
| Series | General (`TOTAL`, `T`), por sexo (`M`, `F`) y juvenil (`Y_LT25`) |
| Unidad | % de la población activa (`PC_ACT`) |
| Ajuste | Desestacionalizada (SA) para todo: nivel, variaciones y percentiles |
| Variación | Mensual e interanual, en puntos porcentuales |
| Percentil histórico | Del nivel y de las dos variaciones, desde 2000-01 |
| Récord | De subida = mayor variación positiva en p. p.; de bajada = mayor negativa; desde 2000-01; mensual e interanual. **Empates:** se devuelven todos los periodos que comparten el récord. **Sin subidas (o sin bajadas):** el récord es «sin dato»; una variación de 0 o de signo contrario no es récord. 2026-12-23. **Decide: Pablo.** |
| Revisiones | Se sobrescribe; se guardan fechas de captura y de revisión. La prueba retrospectiva del bloque 7 usa datos revisados y la web lo dice |
| 2020 | Se guarda siempre; posible exclusión en el récord: bloque 7 |

**Aplicación de R8:** Eurostat no publica variaciones de `une_rt_m` (el dataset solo tiene las unidades `PC_ACT` y `THS_PER`), así que las dos variaciones se calculan y llevan la marca de dato calculado.

**Verificación (2026-11-24):**

- Las cuatro series (`TOTAL.T`, `TOTAL.M`, `TOTAL.F`, `Y_LT25.T`) existen en SA con `PC_ACT` para España, de 1986-04 a 2026-09. Ajustes disponibles: NSA, SA y TC. Dataset actualizado por Eurostat el 2026-11-24.
- **(a) ¿Marca Eurostat qué meses son estimación?** **No con banderas.** Su ficha metodológica (ESMS `une_rt_m`, apartado 18.5 «Data compilation») dice que para España, entre otros países, «Quarterly LFS data are combined with monthly registered unemployment data using a temporal disaggregation Denton model. For the most recent months (for which the LFS data are not yet available), the monthly benchmark factors are forecasted using seasonal ARIMA regression models. The provisional estimates are calculated by multiplying these factors by the available registered unemployment figures». Pero en los datos la única bandera de España es `d` en 1995-12. Por R7 no se inventa la bandera: la explicación va a la página de metodología citando a Eurostat (§9).
- Revisión conocida: datos de 2021-01 a 2023-12 revisados por el Censo 2021, publicados el 3-5-2024 (ESMS `une_rt_m`, apartado de revisiones).

## 5. IPCA

| Campo | Decisión |
|---|---|
| Qué se muestra | La inflación: solo la tasa interanual del IPCA general |
| Origen de la tasa | R8: Eurostat la publica, así que se toma la publicada, sin asterisco |
| Variación | Diferencia en p. p. de la tasa interanual frente a la del mes anterior (confirmado por Pablo el 2026-11-24). Es un cálculo propio y lleva la marca de dato calculado (R8) |
| Percentil | Sobre la tasa interanual y sobre su variación en p. p. (N2) |
| Comparación con antes de cada crisis | Sobre la tasa interanual (Q7) |
| Tasa mensual publicada (`RCH_M`) | No se usa: R2 manda sobre R8 (N3) |

**Verificación (2026-11-24):**

- **(b) ¿Publica Eurostat la tasa interanual ya calculada?** **Sí.** El dataset vigente es `prc_hicp_minr` («HICP – ECOICOP ver.2 – indices and rates of change, monthly data»). Publica `RCH_A` («Annual rate of change») para España de 1997-01 a 2026-10, además de `RCH_M`, `RCH_MV12MAVR` y los índices `I25` e `I15`.
- Los dos datasets citados en el encargo inicial existen, pero están cerrados: `prc_hicp_manr` (tasa anual) y `prc_hicp_mmor` (tasa mensual, «(1996-2025)») terminan en 2025-12 (última actualización 2026-02-06). La ficha de Eurostat lo explica: «The data using the ECOICOP classification (1996-2025) is available in dissemination in Eurostat database and frozen unless error corrections are needed. Data starting from January 2026 are only available under the ECOICOP version 2 classification» (ESMS `prc_hicp`, apartado de series temporales) y «the dataset ECOICOP1 is archived and frozen» (15.3).
- Ruptura de enero de 2026: ver P11 en §11.

## 6. Episodios de referencia

Fechas del Comité de Fechado del Ciclo Económico Español de la Asociación Española de Economía (AEE), aplicadas con la **convención NBER**: la recesión va del trimestre siguiente al pico hasta el valle, ambos incluidos. Un trimestre marca sus tres meses.

| Episodio (etiqueta) | Pico (AEE) | Valle (AEE) | Recesión marcada | Meses marcados |
|---|---|---|---|---|
| 2008 | 2008T2 | 2009T4 | 2008T3-2009T4 | 2008-07 a 2009-12 |
| 2012 | 2010T4 | 2013T2 | 2011T1-2013T2 | 2011-01 a 2013-06 |
| 2020 | 2019T4 | 2020T2 | 2020T1-2020T2 | 2020-01 a 2020-06 |

**Nombre de los episodios:** cada crisis se llama por un solo año: 2008, 2012 y 2020. Así los textos son más sencillos. El nombre no cambia las fechas: la crisis de 2012 es la recesión de 2011T1 a 2013T2, y la página de metodología explicará su duración exacta. 2026-12-30. **Decide: Pablo.**

Fuente de las fechas: [archivo histórico del ciclo económico español](https://www.asesec.org/CFCweb/index.php/archivo-historico-del-ciclo-economico-espanol/) (consultado el 2026-11-24). Cita sugerida por el Comité: Asociación Española de Economía (2015), «Fechado del ciclo económico español», Comité de Fechado del Ciclo Económico Español.

**Decisión sobre la convención (Q1, Pablo, 2026-11-24):** se mantiene la convención NBER. Las duraciones de recesión que publica el Comité (6, 12 y 2 trimestres) solo cuadran con ella; contando el trimestre del pico saldrían 7, 13 y 3.

**Ambigüedad documentada** (pendiente (c): resuelto por decisión, con ambigüedad documentada). Se explica en la página de metodología (§9):

- La página de métodos dice: «Recessions start at the peak and end at the following trough. Expansions start immediately after the trough and end immediately before the following peak» ([methods](https://www.asesec.org/CFCweb/index.php/methods/)).
- La nota del archivo histórico dice: «Se incluye el pico y el valle para contabilizar la duración de la recesión. Ambos se excluyen para contabilizar la duración de la expansión».
- Ninguna de las dos páginas menciona al NBER ni una convención equivalente.

## 7. Comparación con antes de cada crisis

Se calculan y se muestran las dos comparaciones: **punto contra punto** como principal y, debajo, **media contra media** ([especificación de las pantallas, 5.2](../diseno/especificacion-pantallas.md#52-comparación-con-las-crisis)). 2026-12-28. **Decide: Pablo.**

**Excepción, la compraventa de viviendas (#29):** la principal es **media contra media**, con medias de 12 meses. La serie no está desestacionalizada, así que un mes suelto no se puede comparar con cualquier otro. La API lo dice en `comparison_basis`, y la pantalla lo aplica. 2026-12-30. **Decide: Pablo.**

| Comparación | Referencia antes de la crisis | Frente a |
|---|---|---|
| **Media contra media** | Media de los 12 meses (o 4 trimestres) que terminan en el último mes (o trimestre) del trimestre del pico | Media de los últimos 12 meses (o 4 trimestres) |
| **Punto contra punto** | Dato del último mes del trimestre del pico (o del trimestre del pico) | Último dato |

**Medida que se compara (Q7):** el nivel de cada serie. En el IPCA, la tasa interanual. En la financiación a hogares (#20), que se trata como el IPCA, la tasa interanual publicada por el BdE (N1).

Periodos de referencia que resultan de los picos de §6:

| Episodio | Pico | Media de referencia, series mensuales | Media de referencia, series trimestrales | Punto de referencia |
|---|---|---|---|---|
| 2008 | 2008T2 | 2007-07 a 2008-06 | 2007T3 a 2008T2 | 2008-06 / 2008T2 |
| 2012 | 2010T4 | 2010-01 a 2010-12 | 2010T1 a 2010T4 | 2010-12 / 2010T4 |
| 2020 | 2019T4 | 2019-01 a 2019-12 | 2019T1 a 2019T4 | 2019-12 / 2019T4 |

**Reglas de cálculo de las comparaciones.** 2026-12-23. **Decide: Pablo.**

- **Resultado:** cada comparación devuelve tres valores: la referencia, el valor actual y su diferencia (actual frente a referencia), en p. p., puntos o % según R4.
- **Valor actual:** el del último periodo de la serie, o la media de los 12 meses (o 4 trimestres) que terminan en él. Si el último periodo está vacío, es «sin dato»; no se retrocede al anterior (como en R11).
- **Media incompleta:** una media a la que le falta algún periodo es «sin dato». No se calcula con los que quedan.
- Si la referencia o el valor actual es «sin dato», la diferencia también lo es.
- **Redondeo de la diferencia:** se calcula con los valores exactos y se redondea al final. 2026-12-28. **Decide: Pablo.**

**Aviso de metodología:** la referencia de la crisis de 2012 ya está deprimida por la crisis de 2008.

### Comparación con cualquier otro momento

El último periodo se compara con cada uno de los anteriores desde 2000 (R5), en los 15 indicadores y los 3 desgloses del paro. 2026-12-30. **Decide: Pablo.**

- **Medida:** el nivel, como en las crisis (Q7). En la compraventa de viviendas (#29), la media de los 12 meses que terminan en el mes elegido, frente a la de los 12 que terminan en el último. Nunca con menos de 12 meses: si falta alguno, es «sin dato». La primera media es la de 2007-12.
- **Diferencia:** va de entonces a hoy, en la unidad de las variaciones del indicador (R4). Se calcula con los valores exactos y se redondea al final.
- **Último periodo vacío:** el valor actual y todas las diferencias son «sin dato». No se retrocede al anterior.
- **Periodo intermedio vacío o ausente:** aparece como «sin dato», sin saltarse el hueco, y no puede ser récord.
- **Récords, el más alto y el más bajo:** se buscan entre los periodos anteriores al último, y se deciden con los valores **tal como se ven**, redondeados a los decimales del nivel (§2), no con los exactos. Así la pantalla nunca dice que hoy es el dato más alto junto a otro mes con la misma cifra.
- **Empates:** si varios periodos se ven iguales, el más reciente. Ejemplo con valores ficticios: −5,14 en enero y −5,06 en febrero se ven como −5,1; el más bajo es febrero.
- **El dato actual es el récord** solo si su valor visible supera al de todos los anteriores. Ejemplo con valores ficticios: 8,04 no supera a 8,01, porque los dos se ven como 8,0.
- Si ningún periodo anterior tiene dato, no hay récord.

Estos récords son del nivel. Los de las variaciones del paro (§4) no cambian: ahí se devuelven todos los periodos empatados.

## 8. Qué se guarda por serie

Además de los datos (periodo, valor y, si la fuente la trae, la bandera de provisionalidad de R7):

| Metadato | Para qué |
|---|---|
| Fuente | Citar la fuente en cada dato (§9) |
| Código | Identificar la serie en la fuente |
| Fecha de última actualización según la fuente | Requisito de la licencia del INE: citar la fuente y la fecha de la última actualización ([aviso legal del INE](https://www.ine.es/dyngs/AYU/index.htm?cid=125), inventario §2.2) |
| Fecha de captura | Saber cuándo se descargó el dato (R7) |

Dónde da cada fuente la fecha de última actualización (nota de verificación, no es una decisión):

- **Eurostat:** campo `updated` de la respuesta JSON-stat de cada dataset (por ejemplo, `une_rt_m` actualizado el 2026-11-24T11:00:00+01:00).
- **INE:** campo `Ultima_Modificacion` de la tabla en `TABLAS_OPERACION/ETDP`. Formato real: fecha en inglés con la zona de Madrid, por ejemplo `Wed Dec 16 09:00:00 CET 2026` (tabla 6150, consulta del 2026-12-23). El INE no documenta el formato. La ingesta traduce el mes y la zona explícitamente (CET = +01:00, CEST = +02:00) y rechaza cualquier otra. El campo `Fecha` de cada dato es la fecha del periodo de referencia, no la de publicación.
- **Banco de España:** la API no publica la fecha de última actualización ([API del BdE](https://www.bde.es/webbe/es/estadisticas/recursos/api-estadisticas-bde.html)). `source_updated_at` queda vacío para esta fuente: no se inventa ni se sustituye por otra fecha, y la web mostrará la fecha de descarga (V4, §11). 2026-12-23. **Decide: Pablo.**

## 9. Requisitos para el frontend (bloque 6)

Solo se anotan; se construyen en el bloque 6.

- **Página de metodología** con todas las decisiones de este documento:
  - episodios y convención NBER, con la **ambigüedad del texto del Comité de Fechado de la AEE** (§6, Q1);
  - periodos de referencia de las comparaciones, la medida que se compara y el aviso sobre la crisis de 2012 (§7);
  - **redondeo de las comparaciones:** la diferencia se calcula con los valores exactos y se redondea al final, así que puede no coincidir con la resta de los valores que se ven (§7);
  - revisiones (R7);
  - estimaciones del paro mensual, citando a Eurostat (§4, punto a);
  - series que empiezan tarde (R5; en este cuadro, las compraventas desde 2007-01);
  - compraventas sin desestacionalizar (#29);
  - IPCA (§5);
  - variaciones publicadas o calculadas (R8), y la prioridad de R2 sobre R8: las variaciones que publica la fuente y R2 excluye no se usan, como la tasa mensual del IPCA (N3);
  - **IPI SCA reestimado:** la serie SCA de la producción industrial se reestima entera con cada actualización del ajuste estacional, y por eso Eurostat marca como provisional toda la serie. Se explica una vez (Q9);
  - **confianza del consumidor restaurada:** los 7 meses estimados por la Comisión (2024-10 a 2025-04) y el ajuste de nivel de la historia anterior (Q10, P2);
  - **el bono en 2011-2012:** el bono reflejó la crisis de deuda (prima de riesgo) más que anticiparla (Q11).
- **Citar la fuente en cada dato.**
- **Fecha de última actualización** en los datos del INE.
- **Fecha de descarga** en los datos del Banco de España, porque su API no publica la de última actualización (V4, §11).
- **Banco de España:** citarlo como fuente también cuando hay cálculos; sus enlaces se abren en ventana nueva ([aviso legal del BdE](https://www.bde.es/wbe/es/pie/aviso-legal/), inventario §2.2). Afecta a #19, #20 y #22.
- **Marca en los datos calculados por nosotros** (R8).
- **Bandera `p` del IPI:** se guarda siempre y se muestra como `(p)` junto a la cifra afectada del último periodo, con nota al pie, nunca en cada punto del gráfico ([P4](../diseno/especificacion-pantallas.md#2-reglas-comunes), Q9). 2026-12-28. **Decide: Pablo.**

## 10. Bono a 10 años

**Decisión inicial:** el bono entraba solo si se verificaba su licencia (P4) o se encontraba otra fuente con licencia clara; si no se confirmaba su papel de adelantado, se mostraría como contexto, no como señal.

**Decisión final (Q11, Pablo, 2026-11-24):**

- **Entra con la serie del BdE `BE_2_10.10`** (API `D_G2B1I0ZP`), bajo el aviso legal del BdE: citar al BdE como fuente, también cuando hay cálculos ([aviso legal del BdE](https://www.bde.es/wbe/es/pie/aviso-legal/)).
- **Papel: adelantado (invertido)**, con la Conference Board como fuente.
- La página de metodología explica que en 2011-2012 el bono reflejó la crisis de deuda (prima de riesgo) más que anticiparla (§9).
- **Pendiente V5:** consultar la metodología del BdE para esta serie.

**Verificación que llevó a la decisión (2026-11-24):**

1. **Licencia por Eurostat (P4).** El aviso de Eurostat dice: «The following Eurostat data and documents may not be reused for commercial purposes, but non-commercial reuse is possible without restriction: Data identified as belonging to sources other than Eurostat» ([copyright notice](https://ec.europa.eu/eurostat/web/main/help/copyright-notice)). La página no explica cómo se identifican esos datos. La serie `irt_lt_mcby_m` de Eurostat tiene origen BCE.
2. **Licencia del BCE.** El aviso del BCE dice: «users of this website may make free use of the information obtained directly from it subject to the following conditions: When such information is distributed or reproduced, it must appear accurately and the ECB must be cited as the source. […] If the information is modified by the user (e.g. by seasonal adjustment of statistical data or calculation of growth rates) this must be stated explicitly» ([ECB disclaimer and copyright](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html)). La política específica del portal de datos del BCE no se pudo leer.
3. **Serie del BdE (la elegida).** Datos consultados en la API: mensual, en %, de 1991-11 a 2026-10, 420 observaciones; descripción en la ficha de #19.
4. **Clasificación.** El componente del LEI de España de la Conference Board se llama «Long Term Government Bond Yield (inverted)» (<https://www.conference-board.org/topics/business-cycle-indicators/spain>, consultado el 2026-11-24): se refiere al **nivel** del rendimiento con el signo invertido, no a la pendiente de la curva. La página no da más detalle de cómo se construye.

## 11. Pendientes verificados y abiertos

| # | Pendiente | Estado | Resultado y cita |
|---|---|---|---|
| (a) | ¿Marca Eurostat qué meses de `une_rt_m` son estimación? | **Verificado** | No con banderas; lo explica en la metodología (ESMS `une_rt_m`, 18.5). Ver §4 |
| (b) | ¿Publica Eurostat la tasa interanual del IPCA? | **Verificado** | Sí, `prc_hicp_minr`, `unit=RCH_A`. `prc_hicp_manr` y `prc_hicp_mmor` existen pero están congelados en 2025-12 (ESMS `prc_hicp`). Ver §5 |
| (c) | ¿Es el pico de la AEE el último trimestre de expansión? | **Resuelto por decisión, con ambigüedad documentada** | Las páginas del Comité se contradicen; sus duraciones de recesión solo cuadran con la convención NBER, que se mantiene (Q1). Ver §6 |
| P2 | Restauración de la confianza del consumidor de España | **Verificado** | Nota de la Comisión «Restoration of consistent consumer survey time series for Spain» (diciembre de 2025, publicada el 8-1-2026, [PDF](https://economy-finance.ec.europa.eu/document/download/89d26b00-ab6c-440a-87dd-879ae120fa3a_en?filename=Restoration%20of%20consistent%20CONS%20series%20for%20ES%202025.pdf)). En octubre de 2024 el proveedor español de la encuesta a consumidores abandonó el programa; un nuevo proveedor recoge datos desde mayo de 2025 por web, frente al teléfono anterior. La Comisión enlazó los datos nuevos con la historia hasta 2024-09 mediante técnicas econométricas: «This included estimation of the missing data in the 7-month break period and the adjustment of the historical data to the properties of the newly collected data, thereby creating one consistent time series for each survey question». En Eurostat, los meses estimados no llevan bandera (consulta del 2026-11-24). Va a la página de metodología (Q10) |
| P4 | Licencia del bono a 10 años | **Resuelto por decisión** | El bono pasa a la serie del BdE `BE_2_10.10`, bajo el aviso legal del BdE (Q11). Ver §10 |
| P11 | Posible ruptura del IPCA en 2026-01 | **Verificado para el índice general** | Eurostat avisa: «Potential breaks in the HICP data for January 2026 are possible» (ESMS `prc_hicp`, 15.2). Pero el INE dice que la reclasificación no afecta al índice general: «dado que se trata únicamente de una reclasificación de los componentes básicos del IPC, el índice general no se verá afectado, manteniéndose inalterado tanto en su valor como en sus tasas» ([Metodología IPC base 2025](https://www.ine.es/metodologia/t25/metodologia_IPC_base_2025.pdf), enero de 2026, cap. IX «Enlace de series»; el IPCA comparte metodología con el IPC salvo las diferencias que el documento enumera). Eurostat confirma que «Las cifras históricas de inflación para el IPCA de todas las partidas no cambiarán» ([Preguntas y respuestas sobre las mejoras del IPCA](https://www.ine.es/ine/IPCA_ECOICOP.pdf), Eurostat, 15-12-2025, pregunta 8). Además, desde enero de 2026 el IPCA incluye los juegos de azar (Metodología IPC base 2025, «Características técnicas del IPCA», punto 1) |
| V1 | Ajustes del PIB y del consumo para España | **Verificado** | Con `CLV20_MEUR` solo existen NSA y SCA (el inventario decía NSA, SA, CA y SCA). No cambia la elección: SCA |
| V2 | Bandera `p` en toda la serie SCA de la producción industrial | **Verificado** | Se guarda siempre y se explica en la metodología (Q9) |
| V3 | Descripción de la ratio de dudosos (`D_BEEA2020`) | **Abierto** | La API dice «Instituciones financieras. Monetarias. Total créditos dudosos al sector privado residente. Proporción sobre el total». El catálogo dice «Entidades de crédito y EFC. Balance componentes. Créditos. A otros sectores residentes. Ratio de dudosidad». Hay que confirmarlo en la metodología del capítulo 4 del Boletín Estadístico |
| V4 | Fecha de última actualización de las series del BdE | **Resuelto por decisión** | La API no la publica: no está en su [documentación](https://www.bde.es/webbe/es/estadisticas/recursos/api-estadisticas-bde.html) ni en las respuestas del 2026-12-23. `source_updated_at` queda vacío para esta fuente y la web mostrará la fecha de descarga (§8). 2026-12-23. **Decide: Pablo** |
| V5 | Metodología del BdE para el bono (`BE_2_10.10`) | **Abierto** | Datos consultados en la API (§10). Falta la metodología y aclarar el tipo de variable «SUMA» del catálogo |
| V6 | ¿Calcula el BdE la tasa de `BE_3_21.3` con saldos o con flujos? | **Abierto** | No verificado (Q3) |
| V7 | Variaciones publicadas por cada fuente (R8) | **Verificado** | Tabla de §2. La interanual de la producción industrial solo se publica en CA y NSA, no en SCA (N4) |
| — | Clasificación de las hipótesis (#17, #20, #22, #26) | **Abierto** | Sin fuente; pendiente P13 del inventario |
| — | Licencia de las encuestas difundidas por Eurostat (#11, #15, #16) | **Abierto** | Pendiente P3 del inventario |

## 12. Preguntas y respuestas

Todas respondidas. **Decide: Pablo · Fecha: 2026-11-24.**

| # | Pregunta | Respuesta | Afecta a |
|---|---|---|---|
| Q1 | La AEE no confirma que el pico sea el último trimestre de expansión. ¿Se mantiene la convención NBER o se marcan los trimestres del pico como recesión? | Se mantiene la convención NBER (2008T3-2009T4, 2011T1-2013T2, 2020T1-2020T2), porque las duraciones de recesión que publica el Comité (6, 12 y 2 trimestres) solo cuadran con ella. La ambigüedad del texto del Comité se explica en la página de metodología. El pendiente (c) queda «resuelto por decisión, con ambigüedad documentada» | §6, §7, §9 |
| Q2 | ¿Se aplica R2 al pie de la letra a las series que la fuente no ajusta (bono, dudosos, financiación, deuda en % del PIB)? | Sí, en la versión 1: que la fuente no ajuste no prueba que no haya estacionalidad. Revisable más adelante | R2; #17, #19, #20, #22 |
| Q3 | Financiación a hogares: ¿saldo o tasa interanual publicada? | La tasa de crecimiento interanual publicada por el BdE (`BE_3_21.3`). Sigue pendiente verificar si se calcula con saldos o con flujos (V6) | #20 |
| Q4 | Consumo de los hogares: ¿solo el total o también los duraderos? | Solo el total (`P31_S14`) | #25 |
| Q5 | ¿Variaciones publicadas o calculadas a partir del nivel? | Regla general para todas las series: si la fuente publica la variación, se toma la publicada; si no, se calcula y se marca como dato calculado (asterisco + metodología). Sustituye a la regla que solo valía para el IPCA. Es la regla R8 | R8; todas |
| Q6 | ¿Sobre qué se calcula el percentil en el resto de series? | Sobre el nivel y sobre cada variación que tenga la serie, como en el paro | R6; todas |
| Q7 | ¿Qué medida se compara con antes de cada crisis? | El nivel; en el IPCA, la tasa interanual | §7 |
| Q8 | ¿Se descargan datos anteriores a 2000 para las variaciones? | Para las variaciones que calculamos nosotros se descargan también los 12 meses (o 4 trimestres) anteriores a 2000; se muestra desde 2000-01 / 2000T1 | R5; todas |
| Q9 | ¿Cómo se trata la bandera `p` de toda la serie SCA del IPI? | Se guarda siempre (R7); la página de metodología explica una vez que la serie SCA se reestima entera. Cómo se muestra, decidido en el bloque 6: `(p)` junto a la cifra afectada del último periodo, con nota al pie ([P4](../diseno/especificacion-pantallas.md#2-reglas-comunes)), y un aviso en la ficha ([5.3](../diseno/especificacion-pantallas.md#53-avisos-propios-de-cada-indicador)). 2026-12-28. **Decide: Pablo.** | #5, #6, §9 |
| Q10 | ¿Van a la página de metodología los meses estimados de la confianza del consumidor? | Sí: los 7 meses estimados (2024-10 a 2025-04) y el ajuste de nivel de la historia anterior | #11, §9 |
| Q11 | Bono: ¿fuente con licencia clara y papel? | Entra con la serie del BdE `BE_2_10.10` (API `D_G2B1I0ZP`), bajo el aviso legal del BdE (citar al BdE, también cuando hay cálculos). Papel: adelantado (invertido), con la Conference Board como fuente. La página de metodología explica que en 2011-2012 el bono reflejó la crisis de deuda (prima de riesgo) más que anticiparla. Pendiente: consultar sus datos y su metodología en el BdE (datos consultados el 2026-11-24, §10; metodología: V5) | #19, §9, §10 |
| N1 | #20 es ahora una tasa interanual: ¿su último dato y su nivel son la propia tasa?, ¿qué variación lleva? | Sí, la propia tasa. Se trata como el IPCA: variación = diferencia en p. p. frente a la tasa del mes anterior | #20, §7 |
| N2 | ¿El IPCA lleva también percentil de su variación en p. p.? | Sí: percentil de la tasa y de su variación en p. p. Lo mismo para #20, que se trata como el IPCA | #20, #30 |
| N3 | Si la fuente publica una variación que R2 excluye, ¿se usa? | No: R2 manda. Se anota en la página de metodología | R2, R8, §9 |
| N4 | Producción industrial: Eurostat publica la interanual en CA y NSA, no en SCA. ¿Se calcula sobre SCA o se toma la publicada en CA? | Se calcula sobre el índice SCA y se marca como dato calculado, porque es un cálculo sencillo. (La alternativa, si hubiera sido complicado, era tomar la publicada en CA) | #5, #6 |

## 13. Bien o mal, a mejor o a peor

Once indicadores se comparan con su propia historia para decir si están bien o mal, y con su situación de un año antes para decir si van a mejor o a peor. La API lo devuelve en [`GET /situation`](../api/contrato-indicadores.md#respuesta-de-get-situation). 2027-01-01. **Decide: Pablo.**

### Qué se mide y qué es mejor

| Indicador que se juzga | Medida | Qué es mejor | Fuente del signo |
|---|---|---|---|
| PIB | Variación anual | Más alto | Es la serie de referencia del ciclo: OCDE (§1) |
| Producción industrial | Variación anual | Más alto | Componente del índice coincidente de España: [1] |
| Bienes de equipo | Variación anual | Más alto | Componente del índice adelantado de España: [1] |
| Consumo de los hogares | Variación anual | Más alto | Componente del índice coincidente de España («Final Consumption Expenditure»): [1] |
| Tasa de paro | Nivel | Más bajo | Más paro registrado, más probabilidad de recesión en España: [2], p. 45 |
| Empleo previsto en la construcción | Nivel | Más alto | Una de las preguntas del indicador de sentimiento económico, hecho para seguir el PIB: [3], pp. 5 y 18 |
| Confianza del consumidor | Nivel | Más alto | Media de cuatro preguntas que forman parte de ese mismo indicador: [3], pp. 5, 16 y 18 |
| Uso de la capacidad productiva | Nivel | Más alto | «Asociación positiva muy elevada con el ciclo de negocios», en la industria española: [4], p. 31, nota 24 |
| Créditos dudosos | Nivel | Más bajo | Si la ratio sube, baja el crecimiento del PIB en la mayoría de los países; reducirla trae beneficios a medio plazo: [5], pp. 17 y 22-23 |
| Bono a 10 años | Nivel | Más bajo | Componente del índice adelantado de España, con el signo invertido: [1] |
| Inflación | Nivel | Más cerca del 2 % | Objetivo del 2 % a medio plazo, en el que alejarse por arriba es tan indeseable como por abajo: [6] |

La variación anual es la que ya usa la API (R8): publicada en el PIB y el consumo, calculada en los otros dos.

**La bibliografía respalda el signo, no el tamaño del efecto. Por eso todos los indicadores cuentan igual.**

Fuentes, todas leídas en el original el 2027-01-01:

- **[1]** The Conference Board, [nota de los índices adelantado y coincidente de España](https://www.conference-board.org/pdf_free/press/Spain_LEI_PR_2026-08.pdf), datos de agosto de 2026, publicada el 2026-10-09.
- **[2]** Camacho y Ramallo, [«¿Qué indicadores económicos adelantan las recesiones en España?»](https://www.funcas.es/wp-content/uploads/2020/11/M%C3%A1ximo-CAMACHO-Salvador-RAMALLO.pdf), *Papeles de Economía Española* 165, Funcas, 2020. **Ese resultado usa la variación anual del paro registrado, no la tasa de paro.** El mismo artículo usa la tasa en otro ejercicio (pp. 37-38): ahí, un paro alto solo señala recesión si además cae la producción industrial.
- **[3]** Comisión Europea, [guía de las encuestas de coyuntura](https://economy-finance.ec.europa.eu/system/files/2023-02/bcs_user_guide.pdf), 2023.
- **[4]** Cuadrado y Moral-Benito, [«El crecimiento potencial de la economía española»](https://www.bde.es/f/webbde/SES/Secciones/Publicaciones/PublicacionesSeriadas/DocumentosOcasionales/16/Fich/do1603.pdf), Documentos Ocasionales 1603, Banco de España, 2016.
- **[5]** Huljak, Martin, Moccero y Pancaro, [«Do non-performing loans matter for bank lending and the business cycle in euro area countries?»](https://www.ecb.europa.eu/pub/pdf/scpwps/ecb.wp2411~839bc74726.en.pdf), Working Paper 2411, BCE, 2020. España es uno de los doce países. Estudia los cambios de la ratio, no su nivel.
- **[6]** BCE, [declaración sobre la estrategia de política monetaria](https://www.ecb.europa.eu/mopo/strategy/strategy-review/ecb.strategyreview202506_strategy_statement.en.html), 2025. El objetivo es para el conjunto de la zona euro y a medio plazo. **Aplicarlo a España, mes a mes, es una decisión de esta web.**

**Fuera, sin signo:** tasa de ahorro, financiación a los hogares, deuda de los hogares, compraventa de viviendas y los tres desgloses del paro. No hay bibliografía que aclare, para España, cuándo son buena o mala señal.

### Reglas de cálculo

- **Posición:** porcentaje de los **demás** periodos desde 2000 con una medida **estrictamente peor**. Es R11 aplicada a «peor» en lugar de a «menor». No es 100 menos el percentil, que falla con los empates. Los periodos sin dato no cuentan.
- **Toda la historia, también para el pasado:** la posición de 2008 se calcula con los datos de hoy. Si la fuente revisa un dato antiguo o llega uno nuevo, las posiciones pasadas pueden cambiar.
- **Bien:** posición de 50 o más. **Mal:** por debajo de 50.
- **Tendencia:** la posición menos la del mismo periodo un año antes. Más de 5, a mejor; menos de −5, a peor; entre −5 y 5, ambos incluidos, casi igual. En 2000 no hay tendencia, porque la historia empieza ese año (R5).
- **Redondeo:** todo se decide con los valores exactos y se redondea solo al final, a un decimal. Por eso la diferencia entre dos posiciones puede no coincidir con la resta de las que se ven.
- **Hoy:** el último periodo de cada indicador. Si está vacío, es «sin dato»: no se retrocede.
- **Justo antes de cada crisis:** el punto de referencia de su episodio (§7): 2008-06, 2010-12 y 2019-12, o su trimestre.
- **Serie trimestral:** de 2000T1 al último trimestre en el que todos tienen dato. El trimestre de una serie mensual es su último mes.
- **Recuentos:** quien no tiene dato no cuenta, así que cada recuento lleva su total. Hay dos, porque un indicador puede tener posición y no tener tendencia.
- **Falta un indicador entero** (sin cargar o no calculable): se omite, los demás salen igual, y la serie trimestral llega al último trimestre completo de los que quedan.

Ejemplo con valores ficticios, si es mejor más alto: el actual es 12 y los demás son 8, 10, 12, 15 y uno sin dato. De los 4 con dato, 2 son peores que 12: posición 50, bien.

### Grados y textos

Los grados son para los colores. 2027-01-01. **Propone: tutor. Decide: Pablo, al aprobar el PR.**

| Grado | Texto | Posición |
|---|---|---|
| 1 | Muy mal | Menos de 10 |
| 2 | Mal | De 10 a menos de 30 |
| 3 | Algo mal | De 30 a menos de 50 |
| 4 | Algo bien | De 50 a menos de 70 |
| 5 | Bien | De 70 a menos de 90 |
| 6 | Muy bien | 90 o más |

**Titular de hoy,** en dos piezas. 2027-01-01. **Propone: tutor. Decide: Pablo, al aprobar el PR.**

- Primera, entre los que tienen posición: «Más de la mitad está bien», «La mitad está bien» o «Menos de la mitad está bien».
- Segunda, entre los que tienen tendencia: «son más los que mejoran», «mejoran tantos como empeoran» o «son más los que empeoran».
- Se unen con «, pero» si se contradicen (más de la mitad bien y empeoran más, o menos de la mitad bien y mejoran más), y con «, y» en los demás casos.
- Si ningún indicador tiene posición, o ninguno tiene tendencia, no hay titular.

**Titulares de las crisis.** Son fijos: no cambian aunque se revisen los datos.

- «Antes de la crisis de 2008, casi todo iba ya a peor». 2027-01-01. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- «Antes de la crisis de 2012, la economía seguía tocada». 2027-01-01. **Propone: tutor. Decide: Pablo, al aprobar el PR.**
- «Antes de la crisis de 2020, no había una señal clara». 2027-01-01. **Decide: Pablo.**

**Resumen.** 2027-01-01. **Decide: Pablo.** Cifras ficticias:

- Hoy: «3 de los 11 indicadores están en la mitad buena de su historia. En el último año, 6 han ido a peor, 1 a mejor y 4 siguen casi igual.»
- Crisis: «Justo antes de la crisis de 2008, 1 de los 11 indicadores estaba en la mitad buena de su historia. En un año, 9 habían ido a peor, ninguno a mejor y 2 seguían casi igual.»
- Si los dos totales no coinciden, la segunda frase dice el suyo: «En el último año, de los 10 que se pueden comparar, 6 han ido a peor…». Si solo queda uno: «En el último año, el único que se puede comparar ha ido a peor.» Si no queda ninguno, no hay segunda frase. **Propone: Claude. Decide: Pablo, al aprobar el PR.**
