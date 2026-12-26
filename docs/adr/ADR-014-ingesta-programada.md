# ADR-014 · Ingesta programada

- **Estado:** aceptada
- **Fecha:** 2026-12-14
- **Decide:** Pablo (bloque 3: ingesta programada y almacén de series)
- **Revisar:** si GitHub cambia las condiciones del evento `schedule` o si el repositorio deja de ser público.

## Contexto

El observador tiene que descargar cada día las series de las fuentes oficiales (Eurostat, INE y Banco de España) y guardarlas en PostgreSQL ([ADR-009](ADR-009-base-de-datos.md)), con el acceso a datos del [ADR-013](ADR-013-acceso-a-datos-y-migraciones.md). Hace falta decidir dónde se ejecuta la ingesta, con qué frecuencia, qué pasa cuando falla y dónde vive la cadena de conexión de Neon.

El repositorio es público y su rama por defecto es `main` (comprobado con `gh repo view` el 2026-12-14). La API está en el plan gratuito de Render y la base de datos en Neon ([ADR-001](ADR-001-despliegue.md)).

Datos verificados (consultados el 2026-12-14):

- **Evento `schedule` de GitHub Actions** ([GitHub Docs · Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), sección `schedule`):
  - «The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs» y «High load times include the start of every hour».
  - «In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days».
  - «Scheduled workflows will only run on the default branch».
  - «By default, scheduled workflows run in UTC».
  - (Consultado el 2026-12-23) «You can optionally specify a timezone using an IANA timezone string for timezone-aware scheduling». En zonas con horario de verano, las horas que no existen pasan a la siguiente hora válida ([GitHub Docs · Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onschedule), sección `on.schedule`).
  - (Consultado el 2026-12-23) «If the load is sufficiently high enough, some queued jobs may be dropped».
- **Evento `workflow_dispatch`** (misma página): «This event will only trigger a workflow run if the workflow file exists on the default branch».
- **Secretos de GitHub Actions:** se crean a nivel de repositorio, de entorno o de organización ([GitHub Docs · Using secrets in GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)).
- **Secretos de entorno** (consultado el 2026-12-23): «These secrets are only available to workflow jobs that use the environment». Las ramas que pueden usar un entorno se limitan con la opción «Selected branches and tags» ([GitHub Docs · Managing environments for deployment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)). Un job usa un entorno con `jobs.<job_id>.environment` ([Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idenvironment)).
- **Concurrencia** (consultado el 2026-12-23): un grupo de `concurrency` impide que coincidan dos ejecuciones. Solo con `cancel-in-progress: true` se cancela la que está en marcha. Por defecto, solo puede haber una ejecución pendiente en el grupo y una nueva sustituye a la que esperaba ([Workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#concurrency)).
- **Conexión para migraciones en Neon:** «we recommend using a direct (non-pooled) connection when performing migrations» ([Neon · Schema migration with SQLAlchemy](https://neon.com/docs/guides/sqlalchemy-migrations)).
- **Cron Jobs de Render:**
  - Facturación por minuto: la página de precios da tarifas por minuto, desde «$0.00016/minute», y precisa «Prorated by the second». La tabla de cron jobs no tiene instancia gratuita ([Render · Pricing](https://render.com/pricing)).
  - Mínimo mensual: «There is a minimum monthly charge of $1 per cron job service» ([Render · Cron Jobs](https://render.com/docs/cronjobs)).

## Opciones consideradas

| Opción | Dónde se ejecuta |
| --- | --- |
| A | **Workflow de GitHub Actions** con el evento `schedule` y ejecución manual (`workflow_dispatch`) |
| B | **Cron Job de Render** |

## Criterios

| Criterio | A · GitHub Actions | B · Cron Job de Render |
| --- | --- | --- |
| Coste | Ninguno adicional | De pago: por minuto, con un mínimo de 1 $ al mes por cron job |
| Dónde vive la configuración | En el repositorio, revisada por pull request como la CI ([ADR-004](ADR-004-integracion-continua.md)) | En un servicio más, fuera del repositorio |
| Puntualidad | Puede retrasarse con mucha carga | No se ha evaluado |
| Riesgo de que deje de ejecutarse | Se desactiva tras 60 días sin actividad en un repositorio público | No se ha evaluado |

## Decisión

**Opción A: workflow de GitHub Actions** con el evento `schedule` y ejecución manual con `workflow_dispatch`.

- **Frecuencia:** una vez al día, todas las fuentes en la misma ejecución. La ingesta es idempotente (*idempotent*, idempotente): repetirla no duplica ni cambia lo ya guardado, así que una ejecución de más no tiene coste.
- **Hora** (decidido el 2026-12-23): cada día a las **13:23, hora de Madrid**, con `timezone: "Europe/Madrid"` en el propio `schedule`, en lugar de expresarla en UTC. Así la hora no cambia con el horario de verano. Motivos:
  - Eurostat actualiza a las 11:00 y a las 23:00.
  - El INE publica a las 9:00 los coyunturales y, en general, a las 11:00 los estructurales.
  - El minuto 23 evita el comienzo de la hora, cuando GitHub retrasa las ejecuciones.
  - El Banco de España actualiza toda su sección de Estadísticas cada día «alrededor de las 10:15» ([calendario de difusión](https://www.bde.es/webbe/es/estadisticas/calendario/calendario-difusion-estadisticas.html), consultado el 2026-12-23). La página no indica la zona horaria; las 13:23 de Madrid son posteriores tanto si es la de Madrid como si es UTC.
- **Workflow:** `.github/workflows/ingestion.yml`. Primero aplica las migraciones (`alembic upgrade head`) y después ejecuta la ingesta. Si la migración falla, la ingesta no se ejecuta. Un grupo de `concurrency` sin cancelación impide que coincidan dos ejecuciones (la nueva espera). Solo instala las dependencias de producción, desde `uv.lock`, y el job tiene un límite de 15 minutos (20 desde el 2026-12-26, ver [Seguimiento](#seguimiento--2026-12-26-reintentos-en-la-descarga)).
- **Fallos, serie a serie:**
  - si una serie falla en la descarga o en la validación, se rechaza y no se guarda nada de ella;
  - las demás series se guardan;
  - la ejecución termina en rojo, con el error a la vista en el registro del workflow;
  - ninguna serie queda guardada a medias.
- **Conexión a Neon:** directa, sin *pooling*, tanto para la ingesta como para las migraciones. Un solo secreto de GitHub Actions la contiene; nunca está en el repositorio.
- **Secreto** (decidido el 2026-12-23): se llama `DATABASE_URL` y vive en el entorno `production` de GitHub, que solo admite la rama `main`. Solo lo reciben los dos pasos que se conectan a la base, no todo el job. Lo crea Pablo.
- **Alcance de la credencial** (decidido el 2026-12-23): un rol de Neon propio, `observatorio_ingestion`, creado con SQL y sin pertenecer a `neon_superuser`. Puede crear objetos en el esquema `public` y es dueño de sus tablas. Migra e ingiere con la misma credencial. La API usa otro rol, de solo lectura ([ADR-013](ADR-013-acceso-a-datos-y-migraciones.md#usuario-de-neon-observatorio_api)).

Motivos:

1. **GitHub Actions** no añade coste ni servicios, y el workflow se revisa por pull request como el resto del código.
2. **Conexión directa:** la ingesta es un proceso por lotes (*batch*), una vez al día y con pocas conexiones, así que no necesita *pooling*. Las migraciones la requieren según la recomendación de Neon citada arriba. Con un solo secreto hay una sola credencial que gestionar.
3. **Fallos serie a serie:** un error en una fuente no impide guardar las demás, y el rojo obliga a mirarlo.
4. **Cron Job de Render, descartado:** es de pago (por minuto y con un mínimo de 1 $ al mes por cron job) y añade un servicio más fuera del repositorio.

### Descarga (añadido el 2026-12-14, primera ingesta: tasa de paro de Eurostat)

- **Cliente HTTP:** `urllib.request`, de la biblioteca estándar de Python, sin dependencias nuevas. **Decide: Pablo.**
  - Alternativas:
    - `httpx2`: ya está en el grupo de desarrollo, pero habría que pasarlo a producción;
    - `requests`: necesita *stubs* de tipos aparte para mypy estricto.
  - Criterios: no añadir dependencias de producción, tiempo de espera explícito, tipos comprobables con mypy estricto ([ADR-010](ADR-010-comprobacion-de-tipos-python.md)) y bajo volumen (una petición GET por serie).
  - `urlopen` acepta un `timeout` en segundos ([Python · urllib.request](https://docs.python.org/3/library/urllib.request.html#urllib.request.urlopen)).
- **Tiempo de espera:** 30 s por petición.
- **Sin reintentos:** la ejecución diaria se repite sola y el rojo avisa. *Sustituido el 2026-12-26: ver [Seguimiento](#seguimiento--2026-12-26-reintentos-en-la-descarga).*
- **Una petición por serie en Eurostat y en el Banco de España** (dos en el INE, ver más abajo), sin filtros de tiempo (regla R9 de la [especificación](../datos/especificacion-cuadro.md#2-reglas-generales-r1-r12)). Las peticiones son secuenciales, sin paralelismo, siguiendo la guía de uso razonable que Eurostat da para sus API SDMX ([Eurostat · Asynchronous API](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/asynchronous-api)). Para la API Statistics no publica límites.
- **Periodos trimestrales** (añadido el 2026-12-23, ampliación a las 20 series de Eurostat): Eurostat los devuelve como `AAAA-Qn` (por ejemplo, `2026-Q3`) y se guardan con el primer día del trimestre (`2026-07-01`). La guía de la [API Statistics](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/api-statistics) no documenta este formato: se comprobó en las respuestas reales de las 16 series nuevas, todas con el formato de su frecuencia. Una serie trimestral con periodos mensuales, o al revés, se rechaza.
- **Compresión** (añadido el 2026-12-23, tercera fuente): el Banco de España responde siempre en gzip, aunque la petición no lo pida o pida lo contrario (`Accept-Encoding: identity`), y `urllib` no descomprime. La descarga común descomprime, con la biblioteca estándar, solo cuando la respuesta declara `Content-Encoding: gzip`, también en las respuestas de error. Un gzip dañado es un fallo de descarga.
- **Validación:** Eurostat responde HTTP 200 también cuando el filtro no encuentra la serie (comprobado el 2026-12-14 con `unit=XXX`: dimensión de tamaño 0 y sin valores). Por eso la validación estructural de cada respuesta es la que decide si una serie se acepta, no el código HTTP.

### Varias fuentes (añadido el 2026-12-23, segunda fuente: compraventa de viviendas del INE)

- **Lo común y lo propio de cada fuente.** El catálogo, el runner y el guardado son comunes. Cada fuente tiene su lector, una sola función `read_series(entrada, descarga)` que descarga y valida la serie, haga las peticiones que haga, y devuelve una serie validada. El runner solo llama a esa función y no conoce los detalles de ninguna fuente.
  - `ingestion/sources.py`: tipos comunes, errores, lectura de JSON y descarga (`urllib`, 30 s, un solo intento; los reintentos, desde el 2026-12-26, están en `ingestion/retry.py`). No importa ninguna fuente.
  - `ingestion/eurostat.py`, `ingestion/ine.py` e `ingestion/bde.py`: un lector por fuente. Solo importan `sources.py` y el catálogo.
  - `ingestion/readers.py`: elige el lector según el tipo de entrada del catálogo. Es el único módulo que importa los lectores, así que no hay importaciones circulares. Se elige por tipo, y no con un diccionario de funciones, para que mypy compruebe que cada lector recibe su propio tipo de entrada.
  - El catálogo tiene un tipo de entrada por fuente (`EurostatEntry`, `IneEntry`, `BdeEntry`), cada una con sus claves, y rechaza cualquier otra clave.
  - Sin sistema de *plugins* (complementos): añadir una fuente es añadir un módulo, un tipo de entrada y una rama en `readers.py`.
- **INE: dos peticiones por serie**, las dos necesarias. Si falla cualquiera de ellas, la serie falla y no se guarda nada (decidido por Pablo, 2026-12-23):
  1. `DATOS_SERIE/{código}?date=19000101:&det=2`: los datos;
  2. `TABLAS_OPERACION/{operación}`: el campo `Ultima_Modificacion` de la tabla de la serie, que es la fecha de última actualización que exige la licencia del INE (§8 de la especificación).
- **INE: errores.** Un código inexistente responde HTTP 500 con una página HTML, y la descarga lo rechaza. Una función inexistente responde HTTP 200 con un texto plano («La operación indicada no existe»), y una serie sin datos responde HTTP 200 con `"Data": []`. Las dos últimas se rechazan en la validación estructural. Comprobado el 2026-12-23; el INE no documenta sus errores ([API del INE](https://www.ine.es/dyngs/DAB/index.htm?cid=1100)).

### Banco de España (añadido el 2026-12-23, tercera fuente: bono, financiación a hogares y ratio de dudosos)

Con estas tres series, la ingesta tiene las 24 del cuadro. Referencia: [API del Banco de España](https://www.bde.es/webbe/es/estadisticas/recursos/api-estadisticas-bde.html). Lo marcado como «observado» no está documentado: se comprobó en las respuestas reales del 2026-12-23.

- **Una petición por serie:** `listaSeries?idioma=es&series={código}&rango=MAX`. La API admite varios códigos en una petición, pero se piden de uno en uno para que el fallo de una serie no afecte a las demás.
- **`rango=MAX` fijo en el código** (regla R9): sin `rango`, la API devuelve solo los últimos 30 meses.
- **Código:** se guarda el de la API (`D_G2B1I0ZP`). El alias `BE_` del Boletín Estadístico no sirve para pedir la serie (HTTP 412).
- **Periodo:** cada mes lleva la fecha de su día 1 (documentado), con las 09:15Z en invierno y las 08:15Z en verano (observado). El año y el mes se leen del texto, sin convertir la zona horaria, así que el periodo no puede cambiar de mes. Una fecha que no sea día 1 rechaza la serie.
- **Orden:** `fechas` y `valores` van emparejadas por posición (documentado). Llegan de la más reciente a la más antigua (observado); la ingesta no depende de ello.
- **Fecha de última actualización:** la API no la publica. `source_updated_at` queda vacío y no se sustituye por otra fecha (V4 de la especificación). **Decide: Pablo.**
- **Errores:** un código inexistente o un `rango` no válido responden HTTP 412 con un JSON de error (observado), y la descarga lo rechaza. La validación rechaza además una respuesta sin series, con más de una, de otra serie, de otra frecuencia, sin datos o con las dos listas de distinta longitud.
- **Comprobación de recorte** (**decide: Pablo**): `fechaInicio` y `fechaFin` deben ser el primer y el último periodo recibidos. Sirve porque son los límites de la serie completa, no los del trozo recibido: con `rango=30M` llegan 31 meses, desde 2024-05, y `fechaInicio` sigue siendo 1991-11.
  - **Detecta** una respuesta recortada por el principio o por el final, que por R9 borraría historia.
  - **No detecta** un mes que falte en medio, ni un recorte hecho por el propio Banco de España que cambie también `fechaInicio` o `fechaFin`. En esos casos se aplica R9: los periodos se borran y quedan en el registro.

## Riesgos aceptados

Según la página [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), sección `schedule`:

- **Retrasos:** la ejecución puede retrasarse con mucha carga, sobre todo al comienzo de cada hora.
- **Desactivación tras 60 días:** como el repositorio es público, el workflow programado se desactiva tras 60 días sin actividad. Se vigilará con la alerta de ingesta fallida del bloque 9.
- **Solo en la rama por defecto:** el workflow programado y su ejecución manual solo funcionan con el fichero en `main`. Un cambio en el workflow no se ejecuta de forma programada hasta que entra en `main`.
- **Ejecuciones descartadas:** con mucha carga, GitHub puede descartar algunas ejecuciones en cola. Se recupera al día siguiente sin pérdida, porque cada ejecución descarga la serie completa (regla R9).
- **Poder de la credencial:** el rol `observatorio_ingestion` es dueño de las tablas de la ingesta, así que quien tenga la credencial puede borrarlas. Se limita guardándola solo en el entorno `production`, que solo admite `main`, y exponiéndola solo a los pasos que la necesitan.
- **Campos del INE sin documentar:** la [referencia de la API](https://www.ine.es/dyngs/DAB/index.htm?cid=1100) no documenta los campos de `det=2`, los valores de `TipoDato`, `Secreto`, la zona horaria de `Fecha` ni el formato de `Ultima_Modificacion`. La ingesta acepta solo lo comprobado en las respuestas reales del 2026-12-23 y rechaza la serie ante cualquier otra cosa. Si el INE cambia algo, la ejecución se pondrá en rojo.

## Consecuencias

- **Nuevo workflow** `.github/workflows/ingestion.yml`, con las mismas acciones (fijadas por hash), la misma versión de uv que `ci.yml` y solo el permiso `contents: read` ([ADR-004](ADR-004-integracion-continua.md)).
- **El secreto** se crea en el entorno `production` de GitHub, nunca en el código.
- **Los PR de Dependabot no tienen acceso a los secretos de Actions** ([ADR-012](ADR-012-dependabot.md)). No afecta a la ingesta, que solo se ejecuta en `main`.
- **Las migraciones** del [ADR-013](ADR-013-acceso-a-datos-y-migraciones.md) usan la misma conexión directa.

## Pendiente

- **Conexión de la API:** ~~directa o con *pooling*~~. **Resuelto (bloque 4):** directa, con su propio rol de lectura ([ADR-013](ADR-013-acceso-a-datos-y-migraciones.md#seguimiento--2026-12-26-conexión-de-la-api)).
- **Alerta de ingesta fallida:** bloque 9.
- **Series que salen del catálogo:** si se quita una serie del catálogo (`backend/src/observatorio/ingestion/catalogue.toml`), la ingesta deja de descargarla, pero su fila de `series` y sus observaciones siguen en la base. Qué hacer con ellas está pendiente (2026-12-14, conforme Pablo).

## Seguimiento · 2026-12-26: reintentos en la descarga

**Decide: Pablo.** Sustituye a «Sin reintentos» y al límite de 15 minutos del job.

**Motivo:** el 2026-12-24, Eurostat respondió HTTP 500 en 1 de las 24 series y la ejecución acabó en rojo. La serie siguiente, un segundo después, se descargó bien. Un fallo pasajero de una fuente no debe poner en rojo la ingesta.

- **Intentos:** hasta 3 por descarga, con pausas de 5 y 20 segundos.
- **Se reintenta** con HTTP 5xx, HTTP 429, tiempo agotado o error de red, incluidas una respuesta cortada a medias (`IncompleteRead`) y una que no es HTTP válido (`BadStatusLine`). Antes, estas dos respuestas no se capturaban y habrían detenido toda la ingesta.
- **No se reintenta** con otro HTTP 4xx ni con una respuesta que no pasa la validación.
- **Gzip dañado:** tampoco se reintenta, porque la respuesta llegó, pero no es válida.
- **`Retry-After`:** se ignora. Es la cabecera con la que un servidor puede indicar cuánto esperar. Se usan siempre las pausas fijas. No se ha comprobado si las fuentes la envían.
- **Máximo por ejecución:** 3 minutos de pausas y reintentos, compartidos por todas las series. Los primeros intentos no cuentan. Solo se reintenta si aún caben la pausa y los 30 s de espera de la petición.
- **Límite del job:** `timeout-minutes` pasa de 15 a 20. Son 25 peticiones de hasta 30 s (12,5 minutos), 3 minutos de reintentos y la preparación.
- **Registro:** cada reintento deja un aviso (`WARNING`) con la URL y el motivo, y también queda un aviso si no se reintenta por haber llegado al máximo. Agotados los intentos, la serie falla como hasta ahora: no se guarda nada de ella, las demás siguen y la ejecución termina en rojo.
- **Código:** `ingestion/retry.py` envuelve la descarga de `ingestion/sources.py`. Los lectores y el runner no cambian. Sin dependencias nuevas.

Límites conocidos:

- **Caída total de Eurostat:** sus series van primero y agotan los 3 minutos, así que el INE y el Banco de España se quedan sin reintentos en esa ejecución. Conservan su primer intento.
- **Código inexistente en el INE:** responde HTTP 500, así que también se reintenta. Cuesta al menos 25 segundos y la serie falla igual.
- **Los 30 s limitan cada espera de red, no la descarga completa** ([Python · urllib.request](https://docs.python.org/3/library/urllib.request.html#urllib.request.urlopen)). Una respuesta muy lenta puede superarlos, y con ellos el máximo de 3 minutos. El tope final son los 20 minutos del job.

## Seguimiento · 2026-12-26: retraso de las ejecuciones programadas

Las dos primeras ejecuciones programadas no salieron a las 13:23, sino más de seis horas después (hora de Madrid, según el registro de GitHub Actions):

| Día | Inicio | Resultado |
| --- | --- | --- |
| 2026-12-24 | 19:57 | 23 series guardadas y 1 fallida, por el HTTP 500 de Eurostat del apartado anterior |
| 2026-12-25 | 19:50 | 24 series guardadas |

- **Causa: pendiente de verificar.** GitHub avisa de que las ejecuciones programadas pueden retrasarse con mucha carga (ver «Riesgos aceptados»), pero no se ha comprobado que sea este el motivo.
- **Sin efecto en los datos:** ninguna de las dos encontró datos nuevos ni revisados, y cada ejecución descarga la serie completa (regla R9). El fallo del día 24 no se debe al retraso, y esa serie se descargó bien el 25.
