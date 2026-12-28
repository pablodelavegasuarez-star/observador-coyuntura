# ADR-013 · Acceso a datos y migraciones

- **Estado:** aceptada
- **Fecha:** 2026-12-14
- **Decide:** Pablo (bloque 3: ingesta programada y almacén de series)
- **Revisar:** al crear el primer modelo (comprobación con mypy estricto, ver «Pendiente»), si SQLAlchemy publica una nueva serie principal o si Neon cambia su recomendación sobre las conexiones para migraciones.

## Contexto

El [ADR-009](ADR-009-base-de-datos.md) fija PostgreSQL en todos los entornos (local, integración continua y Neon en producción) y deja pendientes para el bloque 3 la herramienta de acceso a datos y la de migraciones de esquema. Condicionan la decisión:

- **Capas** ([ADR-006](ADR-006-estructura-del-sistema.md)): el acceso a la base de datos vive en `storage/`; `ingestion` y `api` dependen de él, y `analytics` no lo importa.
- **Tipos** ([ADR-010](ADR-010-comprobacion-de-tipos-python.md)): mypy en modo estricto forma parte de la CI, así que el acceso a datos tiene que poder comprobarse sin relajar esa configuración.
- **Un solo motor** en los tres entornos: las migraciones (*schema migrations*, migraciones de esquema) se tienen que aplicar igual en local, en la CI y en Neon.

Datos verificados (consultados el 2026-12-14):

- **Serie actual de SQLAlchemy.** sqlalchemy.org presenta la 2.1 como «Current Release Series (2.1)» (2.1.10, del 2026-12-04) y la 2.0 como «Maintenance Release» ([SQLAlchemy](https://www.sqlalchemy.org/)).
- **Modelos tipados con `Mapped[...]`.** Las anotaciones `Mapped` sirven «to indicate to typing tools such as Mypy and Pylance an accurate representation of how the attribute will behave at runtime» ([SQLAlchemy 2.1 · Table Configuration with Declarative](https://docs.sqlalchemy.org/en/21/orm/declarative_tables.html)).
- **El plugin de mypy está obsoleto.** La documentación de la 2.0 avisa: «The SQLAlchemy Mypy Plugin is DEPRECATED, and will be removed in the SQLAlchemy 2.1 release». Y sobre el estilo declarativo nuevo: «will enjoy full compliance with pep-484 as well as working correctly within IDEs and other typing tools, without the need for plugins» ([SQLAlchemy 2.0 · Mypy / Pep-484 Support for ORM Mappings](https://docs.sqlalchemy.org/en/20/orm/extensions/mypy.html)). El índice de extensiones de la 2.1 ya no lo incluye ([SQLAlchemy 2.1 · ORM Extensions](https://docs.sqlalchemy.org/en/21/orm/extensions/index.html)).
- **psycopg 3 es el driver por defecto en la 2.1.** «Changed in version 2.1: `psycopg` is now the default dialect for the `postgresql://` dialect series, replacing `psycopg2`». La forma explícita de la cadena es `postgresql+psycopg://user:password@host:port/dbname[?key=value&key=value...]` ([SQLAlchemy 2.1 · PostgreSQL](https://docs.sqlalchemy.org/en/21/dialects/postgresql.html)).
- **Alembic.** «Alembic is a lightweight database migration tool for usage with the SQLAlchemy Database Toolkit for Python» ([Alembic](https://alembic.sqlalchemy.org/en/latest/)). Las migraciones son scripts versionados en la carpeta `versions/`: «This directory holds the individual version scripts» ([Alembic · Tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html)).
- **Neon con SQLAlchemy y Alembic.** Neon tiene una guía oficial: «This guide demonstrates how to use SQLAlchemy/Alembic to manage schema migrations for a Lakebase Postgres database». Para las migraciones recomienda la conexión directa: «we recommend using a direct (non-pooled) connection when performing migrations» ([Neon · Schema migration with SQLAlchemy](https://neon.com/docs/guides/sqlalchemy-migrations), página actualizada el 2026-11-18).

## Opciones consideradas

| Opción | Acceso a datos | Migraciones |
| --- | --- | --- |
| A | **SQLAlchemy 2.1** (ORM con modelos tipados) y psycopg 3 | **Alembic** |
| B | SQL escrito a mano con psycopg 3 | Scripts SQL propios o una herramienta aparte |
| C | Un ORM más ligero | La herramienta que ofrezca ese ORM, si la tiene |

## Criterios

| Criterio | A · SQLAlchemy + Alembic | B · SQL a mano | C · ORM ligero |
| --- | --- | --- | --- |
| Estándar en Python | Sí: la referencia del ecosistema | Habitual, sin capa común | Menos extendido |
| Tipos con mypy estricto | Modelos `Mapped[...]` sin plugin | Los resultados de las consultas llegan sin tipos de dominio; hay que tiparlos a mano | Depende del ORM |
| Migraciones versionadas | Alembic, del mismo autor, con scripts en el repositorio | Hay que construir o elegir otra herramienta | Depende del ORM |
| Un solo motor en los tres entornos | Sí, con guía oficial de Neon | Sí | Depende del ORM |

## Decisión

**Opción A:**

- **Acceso a datos:** SQLAlchemy de la serie **2.1**, la actual, con modelos tipados `Mapped[...]` y **sin el plugin de mypy**, que está obsoleto.
- **Driver:** psycopg 3.
- **Migraciones:** Alembic.
- **Versiones concretas:** las fija uv en `uv.lock`, respetando la cuarentena de 7 días del [ADR-003](ADR-003-cuarentena-dependencias.md).

Las migraciones viven en el repositorio y se aplican igual en local, en la CI y en Neon. Contra Neon usan la conexión directa, sin *pooling*, siguiendo la recomendación de Neon citada arriba. El secreto que la contiene se define en el [ADR-014](ADR-014-ingesta-programada.md).

Motivos:

1. Es el estándar en Python, y Alembic es su herramienta de migraciones, del mismo proyecto.
2. Los modelos `Mapped[...]` encajan con mypy estricto ([ADR-010](ADR-010-comprobacion-de-tipos-python.md)) sin plugins.
3. Las migraciones quedan versionadas en el repositorio y pasan por pull request como el resto del código.
4. Un solo motor y las mismas migraciones en los tres entornos mantienen la paridad entre entornos (*dev/prod parity*) del [ADR-009](ADR-009-base-de-datos.md).
5. **SQL a mano, descartado:** obliga a tipar a mano los resultados y a construir o elegir aparte el mecanismo de migraciones.
6. **ORM ligero, descartado:** menos extendido, y sus tipos y migraciones dependen de cada herramienta.

## Consecuencias

- **Nuevas dependencias del backend:** SQLAlchemy, Alembic y psycopg 3. Se añadirán con uv en el paso que las use, no en este ADR, y pasarán por la cuarentena y por Dependabot ([ADR-012](ADR-012-dependabot.md)).
- **Capas:** los modelos y las sesiones viven en `storage/`. `analytics` sigue sin importar nada de la base de datos ([ADR-006](ADR-006-estructura-del-sistema.md)).
- **Integración continua:** las migraciones se aplicarán contra el PostgreSQL temporal de la CI previsto en el [ADR-009](ADR-009-base-de-datos.md). El cambio de `ci.yml` se hará cuando existan.
- **La cadena de conexión** sigue fuera del repositorio, en variables de entorno.

## Pendiente

- **Modelo de datos:** ~~tablas y columnas~~. **Resuelto (2026-12-14):** tablas `series` y `observations`, decididas por Pablo, en `backend/src/observatorio/storage/models.py` y en la primera migración (`backend/migrations/`).
- **mypy estricto:** ~~se comprobará con el primer modelo~~. **Resuelto (2026-12-14):** `uv run mypy` pasa sin errores con SQLAlchemy 2.1.10, Alembic 1.20.1 y mypy 2.4.1 en modo `strict`, sin el plugin y sin cambiar la configuración del [ADR-010](ADR-010-comprobacion-de-tipos-python.md). La comprobación se ha ampliado a la carpeta `migrations/` (más cobertura, no menos).
- **Variante de psycopg en producción:** se instala `psycopg[binary]`, que trae compilada la librería cliente `libpq` y funciona igual en Windows y en la CI sin compilador. La guía de instalación de psycopg la marca como «recommended for most users» y presenta la instalación local (`psycopg[c]`) como «the preferred way to install Psycopg for a production site» ([psycopg · Installation](https://www.psycopg.org/psycopg3/docs/basic/install.html)). Como producción instalará con el mismo `uv.lock`, **`psycopg[binary]` llegará también a producción** mientras no se cambie. ~~La variante para producción se decide en el bloque 4~~. **Resuelto (2026-12-28, decide: Pablo):** se mantiene `psycopg[binary]` en producción, porque no exige compilador ni `libpq` en el servidor. Se acepta aunque no sea la variante que la guía prefiere para producción. **Revisar** al preparar el contenedor de Cloud Run.
- **Conexión de la API:** ~~directa o con *pooling*~~. **Resuelto (bloque 4):** directa. Ver el seguimiento.

## Seguimiento · 2026-12-26: conexión de la API

Construida en el [PR #44](https://github.com/pablodelavegasuarez-star/observador-coyuntura/pull/44) (`create_read_only_engine`, en `storage/database.py`) y en producción desde el 2026-12-24.

### Directa, sin *pooling*

La API fija el límite de cada consulta (`statement_timeout`) al abrir la conexión. La conexión con *pooling* de Neon pasa por PgBouncer, que solo admite al abrirla una lista corta de parámetros, y ese no está. Neon da dos salidas: quitar el parámetro o usar la conexión directa ([Neon · Connection errors](https://neon.com/docs/connect/connection-errors#unsupported-startup-parameter), consultado el 2026-12-26). Se usa la directa para conservar el límite.

- **Contra la recomendación general:** Neon aconseja *pooling* por defecto y la directa solo para lo que necesita una sesión continua ([Neon · Connection pooling](https://neon.com/docs/connect/connection-pooling), consultado el 2026-12-26).
- **Coste aceptado:** el número de conexiones directas es limitado: unas 105 en el tamaño más pequeño de Neon, según la misma página. **Revisar** si la API pasa a tener varias copias.
- **En producción:** el 2026-12-26 el endpoint responde 200 con datos. No se ha leído la cadena guardada en Render, porque es secreta; que sea la directa se deduce de que la otra rechazaría la conexión.

### Sesiones y tiempos

- **Solo lectura:** cada sesión se abre con `default_transaction_read_only`. Es una segunda barrera, además de los permisos del usuario.
- **Conexiones dormidas:** Neon suspende la base tras 5 minutos sin uso ([Neon · Connection latency](https://neon.com/docs/connect/connection-latency)). Por eso cada conexión se comprueba antes de usarla y se renueva a los 4 minutos.

| Límite | Valor |
| --- | --- |
| Esperar una conexión libre | 10 s |
| Conectar, por cada dirección IP del servidor | 10 s |
| Cada consulta | 5 s |
| Red sin respuesta (solo en Linux) | 5 s |

En el peor caso se suman y superan los 25 s. La pantalla espera hasta 2 minutos.

### Usuario de Neon: `observatorio_api`

La API usa su propio usuario, `observatorio_api`, con `SELECT` solo en `series` y `observations`. Lo creó Pablo; no es el de la ingesta ([ADR-014](ADR-014-ingesta-programada.md)), que es dueño de las tablas.

- **Motivo:** mínimo privilegio. La API está expuesta a Internet; si su credencial se filtrase, solo permitiría leer datos que ya son públicos.
- **Consecuencia:** si la API necesita leer una tabla nueva, habrá que darle permiso.
- **Permisos comprobados en Neon por Pablo (2026-12-24):** en `observations`, `SELECT` sí y `DELETE` no.
- **Pendiente de verificar:** `INSERT` y `UPDATE` en `observations`, y todos los permisos en `series`. No se pueden comprobar desde el repositorio.

### `/health` asíncrono

`/health` es una función asíncrona (`async`). Los endpoints que consultan la base comparten un número limitado de hilos (*threads*); si la base se cuelga, pueden ocuparlos todos. Un endpoint asíncrono no necesita ninguno ([FastAPI · Concurrency and async / await](https://fastapi.tiangolo.com/async/#path-operation-functions)), así que sigue respondiendo.

Por eso `/health` solo dice que la API está en marcha: **no comprueba la base de datos**.
