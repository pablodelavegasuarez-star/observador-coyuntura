# ADR-014 · Ingesta programada

- **Estado:** aceptada
- **Fecha:** 2026-12-14
- **Decide:** Pablo (bloque 3: ingesta programada y almacén de series)
- **Revisar:** al fijar la hora de ejecución (ver «Pendiente»), si GitHub cambia las condiciones del evento `schedule` o si el repositorio deja de ser público.

## Contexto

El observador tiene que descargar cada día las series de las fuentes oficiales (Eurostat, INE y Banco de España) y guardarlas en PostgreSQL ([ADR-009](ADR-009-base-de-datos.md)), con el acceso a datos del [ADR-013](ADR-013-acceso-a-datos-y-migraciones.md). Hace falta decidir dónde se ejecuta la ingesta, con qué frecuencia, qué pasa cuando falla y dónde vive la cadena de conexión de Neon.

El repositorio es público y su rama por defecto es `main` (comprobado con `gh repo view` el 2026-12-14). La API está en el plan gratuito de Render y la base de datos en Neon ([ADR-001](ADR-001-despliegue.md)).

Datos verificados (consultados el 2026-12-14):

- **Evento `schedule` de GitHub Actions** ([GitHub Docs · Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), sección `schedule`):
  - «The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs» y «High load times include the start of every hour».
  - «In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days».
  - «Scheduled workflows will only run on the default branch».
  - «By default, scheduled workflows run in UTC».
- **Evento `workflow_dispatch`** (misma página): «This event will only trigger a workflow run if the workflow file exists on the default branch».
- **Secretos de GitHub Actions:** se crean a nivel de repositorio, de entorno o de organización ([GitHub Docs · Using secrets in GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)).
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
- **Hora:** pendiente (ver «Pendiente»).
- **Fallos, serie a serie:**
  - si una serie falla en la descarga o en la validación, se rechaza y no se guarda nada de ella;
  - las demás series se guardan;
  - la ejecución termina en rojo, con el error a la vista en el registro del workflow;
  - ninguna serie queda guardada a medias.
- **Conexión a Neon:** directa, sin *pooling*, tanto para la ingesta como para las migraciones. Un solo secreto de GitHub Actions la contiene; nunca está en el repositorio.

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
- **Sin reintentos:** la ejecución diaria se repite sola y el rojo avisa.
- **Una petición por serie**, sin filtros de tiempo (regla R9 de la [especificación](../datos/especificacion-cuadro.md#2-reglas-generales-r1-r10)). Las peticiones son secuenciales, sin paralelismo, siguiendo la guía de uso razonable que Eurostat da para sus API SDMX ([Eurostat · Asynchronous API](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/asynchronous-api)). Para la API Statistics no publica límites.
- **Validación:** Eurostat responde HTTP 200 también cuando el filtro no encuentra la serie (comprobado el 2026-12-14 con `unit=XXX`: dimensión de tamaño 0 y sin valores). Por eso la validación estructural de cada respuesta es la que decide si una serie se acepta, no el código HTTP.

## Riesgos aceptados

Según la página [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), sección `schedule`:

- **Retrasos:** la ejecución puede retrasarse con mucha carga, sobre todo al comienzo de cada hora.
- **Desactivación tras 60 días:** como el repositorio es público, el workflow programado se desactiva tras 60 días sin actividad. Se vigilará con la alerta de ingesta fallida del bloque 9.
- **Solo en la rama por defecto:** el workflow programado y su ejecución manual solo funcionan con el fichero en `main`. Un cambio en el workflow no se ejecuta de forma programada hasta que entra en `main`.

## Consecuencias

- **Nuevo workflow** en `.github/workflows/`, con las acciones fijadas por hash y los permisos mínimos, como los demás ([ADR-004](ADR-004-integracion-continua.md)). Se escribirá en otro paso.
- **El secreto** se crea en los ajustes del repositorio, nunca en el código.
- **Los PR de Dependabot no tienen acceso a los secretos de Actions** ([ADR-012](ADR-012-dependabot.md)). No afecta a la ingesta, que solo se ejecuta en `main`.
- **Las migraciones** del [ADR-013](ADR-013-acceso-a-datos-y-migraciones.md) usan la misma conexión directa.

## Pendiente

- **Hora de ejecución:** se fijará tras verificar la hora de publicación de cada fuente. Se expresa en UTC y conviene evitar el comienzo de la hora, por los retrasos citados.
- **Conexión de la API** (directa o con *pooling*): se decide en el bloque 4.
- **Alerta de ingesta fallida:** bloque 9.
- **Alcance de la credencial:** qué rol de Neon y con qué permisos usa la cadena del secreto, con el mínimo privilegio que requiera la ingesta.
- **Nombre del secreto:** se fijará al escribir el workflow.
- **Series que salen del catálogo:** si se quita una serie del catálogo (`backend/src/observatorio/ingestion/catalogue.toml`), la ingesta deja de descargarla, pero su fila de `series` y sus observaciones siguen en la base. Qué hacer con ellas está pendiente (2026-12-14, conforme Pablo).
