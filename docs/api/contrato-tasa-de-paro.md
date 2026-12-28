# Contrato de la API · Tasa de paro

- **Estado:** aceptado. El endpoint y la pantalla están construidos a partir de este documento y en producción desde el 2026-12-24. Sigue vigente hasta el pull request que construya los endpoints del [contrato de los indicadores](contrato-indicadores.md), que lo sustituirá.
- **Fecha:** 2026-12-23
- **Decide:** Pablo
- **Reglas de origen:** [especificación del cuadro](../datos/especificacion-cuadro.md), R4, R5, R7, R8, R11, §4 y §6.
- **Modelos:** [`backend/src/observatorio/api/unemployment_rate.py`](../../backend/src/observatorio/api/unemployment_rate.py).

## Petición

`GET /indicators/unemployment-rate`, sin parámetros ni usuario. Con datos responde 200 y el JSON que se describe aquí.

## Reglas generales

1. **Todos los campos están siempre.** «Sin dato» es `null`; nunca se omite el campo.
2. **Los meses van como `"2026-10"`**, no como fecha completa: el navegador puede cambiar de mes una fecha completa según la zona horaria. El frontend no los convierte a un instante con hora.
3. **Los valores son números JSON, no textos.** La API calcula con los valores exactos y redondea al final a un decimal. Los empates se alejan de cero: 12,25 es 12,3 y −12,25 es −12,3. El cero va sin signo.
4. **El frontend no calcula ni redondea.** Solo da formato: coma decimal y siempre un decimal. JSON no distingue `10` de `10.0`, así que un 10 se muestra como «10,0».
5. **Los textos fijos** (nombre, unidad, ajuste) llegan escritos en español y se muestran tal cual.

## Campos

Donde la tabla da un valor entre comillas, es fijo: la API envía siempre ese.

| Campo | Tipo | ¿Null? | Regla |
|---|---|---|---|
| `id` | texto | No | `"unemployment-rate"` |
| `name` | texto | No | `"Tasa de paro"` |
| `unit` | texto | No | `"% de la población activa"` (§4). Es la unidad de `latest.value` y de `series[].value` |
| `adjustment` | texto | No | `"Desestacionalizada"` (§4). Va en el contrato porque la pantalla no podría saberlo de otro modo. 2026-12-23. **Decide: Pablo.** |
| `frequency` | texto | No | `"M"`, mensual |
| `latest` | objeto | No | Último dato: idéntico al último elemento de `series`. Ver «Último mes vacío» |
| `latest.period` | mes | No | Último mes de la serie |
| `latest.value` | número | Sí | Valor de ese mes |
| `latest.flag` | texto | Sí | Bandera de la fuente. Ver «Banderas» |
| `monthly_change` | objeto | No | Variación del último mes frente al mes anterior (R4) |
| `monthly_change.value` | número | Sí | Null si falta cualquiera de los dos meses (R12) |
| `monthly_change.unit` | texto | No | `"p. p."`, puntos porcentuales |
| `monthly_change.calculated` | booleano | No | `true`: la calculamos nosotros porque Eurostat no la publica. La pantalla la marca con un asterisco (R8) |
| `yearly_change` | objeto | No | Variación del último mes frente al mismo mes del año anterior (R4). Mismos tres campos y reglas que `monthly_change` |
| `percentile` | número de 0 a 100 | Sí | Percentil del nivel: porcentaje de los demás meses desde 2000-01 con un valor estrictamente menor que el último (R11) |
| `series` | lista de objetos | No | Todos los meses desde 2000-01 hasta el último, en orden y sin saltos. Ver «Mes ausente» |
| `series[].period` | mes | No | |
| `series[].value` | número | Sí | |
| `series[].flag` | texto | Sí | Bandera de la fuente |
| `episodes` | lista de objetos | No | Episodios de crisis (§6), en orden: los tres de los ejemplos |
| `episodes[].label` | texto | No | `"2008"`, `"2011-2013"` o `"2020"` |
| `episodes[].first_month` | mes | No | Primer mes marcado como recesión, incluido |
| `episodes[].last_month` | mes | No | Último mes marcado como recesión, incluido |
| `source` | objeto | No | Fuente que se cita junto al dato |
| `source.name` | texto | No | `"Eurostat"` |
| `source.series_code` | texto | No | `"une_rt_m.M.SA.TOTAL.PC_ACT.T.ES"`, el código guardado en la base |
| `source.url` | texto | No | Ver «Enlace a la fuente» |
| `source.updated_on` | día | Sí | Última actualización según la fuente (`source_updated_at`) |
| `source.fetched_on` | día | No | Última descarga de la serie (`last_fetched_at`) |

**Días:** `updated_on` y `fetched_on` van como `"2026-12-02"`, el día natural en hora de Madrid. La API convierte el instante guardado en UTC; el frontend no aplica ninguna zona horaria.

**Mes ausente.** Si a la base le falta un mes intermedio, la API lo envía con `value` y `flag` a null, y la gráfica deja un hueco, sin unir los puntos. No se distingue de un mes que la fuente publica vacío, salvo que este traiga bandera. 2026-12-23. **Decide: Pablo.**

**Último mes vacío.** Si el último mes existe pero no tiene valor, `latest` es ese mes con `value` null. No se retrocede al anterior (R11). Las dos variaciones y el percentil también son null. 2026-12-23. **Decide: Pablo.**

**Enlace a la fuente.** `source.url` es siempre <https://ec.europa.eu/eurostat/databrowser/view/une_rt_m/default/table?lang=en>. Lleva a la tabla del conjunto de datos («Unemployment by sex and age - monthly data»), no a nuestra serie. No consta que sea una dirección permanente. El DOI, <https://doi.org/10.2908/une_rt_m>, no se usa porque abre la ficha del conjunto de datos y no la tabla (comprobado el 2026-12-23).

## Banderas

La API envía el código de Eurostat tal cual y no inventa ninguno (R7). La pantalla muestra su significado; si no conoce el código, lo muestra sin traducir.

| Código | Significado |
|---|---|
| `b` | Ruptura de la serie |
| `c` | Confidencial |
| `d` | Definición distinta (ver metadatos) |
| `e` | Estimado |
| `f` | Previsión |
| `n` | No significativo |
| `p` | Provisional |
| `u` | Fiabilidad baja |
| `z` | No aplicable |

Fuente: [Eurostat · Symbols and abbreviations](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Tutorial:Symbols_and_abbreviations) (consultado el 2026-12-23; traducción nuestra). Esa página no aclara si un dato puede llevar varias banderas: una combinación se trata como un código desconocido.

## Errores

El cuerpo es siempre `{"detail": "…"}`, sin detalles internos.

| Código | Cuándo | `detail` |
|---|---|---|
| 404 | El indicador pedido en `/indicators/…` no existe | `"Indicador no encontrado."` |
| 503 | La base de datos no está disponible, o la serie está sin cargar | `"Los datos no están disponibles en este momento."` |

- **Serie sin cargar:** no existe en la base, nunca se ha descargado (`last_fetched_at` vacío) o no tiene ningún periodo desde 2000-01.
- Las dos causas del 503 llevan el mismo mensaje; el motivo solo se escribe en el registro del servidor, sin contraseñas ni cadenas de conexión.
- La pantalla se guía por el código HTTP, no por el texto. Cualquier respuesta distinta de 200, o la falta de respuesta, se trata como «datos no disponibles».

## Conexión entre la pantalla y la API

Están en direcciones distintas, y el navegador bloquea la llamada si la API no autoriza a la pantalla ([CORS](https://fastapi.tiangolo.com/tutorial/cors/)).

| Variable | La lee | Contenido | Ejemplo en local |
|---|---|---|---|
| `CORS_ALLOWED_ORIGINS` | API | Orígenes autorizados, separados por comas y sin barra final | `http://localhost:5173` |
| `VITE_API_BASE_URL` | Frontend, [al compilar](https://vite.dev/guide/env-and-mode) | Dirección de la API, sin barra final | `http://127.0.0.1:8000` |

- La API autoriza solo esos orígenes, solo el método GET y sin credenciales. Nunca `*`. Sin la variable, no autoriza ninguno. Un origen con `*` o con barra final se ignora, con un aviso en el registro.
- `VITE_API_BASE_URL` queda visible en la web publicada: no puede contener secretos. Sin ella, la pantalla muestra «datos no disponibles» y la compilación no falla.

## Evolución del contrato

- **Añadir un campo es compatible.** La pantalla ignora los campos que no conoce.
- **Quitar un campo, renombrarlo o cambiar su tipo** exige cambiar este contrato, la API y la pantalla en el mismo pull request.
- Los modelos estrictos comprueban lo que **envía** la API, no lo que **acepta** la pantalla. Que rechacen un campo de más no autoriza a la pantalla a hacerlo.

## Ejemplos

Datos **ficticios**: los valores, las banderas y las fechas de actualización y descarga son inventados. El rótulo va en el nombre del fichero porque dentro del JSON sería un campo fuera del contrato. Los episodios, los códigos y los textos fijos son los reales.

| Fichero | Qué enseña |
|---|---|
| [`unemployment-rate.fictitious.json`](examples/unemployment-rate.fictitious.json) | Respuesta completa, con tres banderas |
| [`unemployment-rate-no-data.fictitious.json`](examples/unemployment-rate-no-data.fictitious.json) | Sin dato en 2014-05 y en el último mes, y sin fecha de actualización |

Los usan las pruebas del backend ([`test_unemployment_rate_contract.py`](../../backend/tests/test_unemployment_rate_contract.py)), que también comprueban que sus cifras cuadran con `analytics`, y las del frontend.

## Fuera del contrato

Récords, comparación con las crisis, percentil de las variaciones y filtro por fechas.
