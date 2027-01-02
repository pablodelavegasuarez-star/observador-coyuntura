# Observador de coyuntura

Observador de la coyuntura económica en España para seguir una posible recesión:

- **Indicadores adelantados y coincidentes** de fuentes oficiales: Eurostat, INE y Banco de España.
- **Comparación histórica** con las crisis de 2008, 2012 y 2020.
- **Semáforo de señales** que resume lo que dicen los indicadores.
- **Panel personal** con usuario.

## Estado

En construcción. Es un proyecto de aprendizaje. La web publicada tiene:

- **la portada**, con el último dato nuevo, la economía en seis preguntas, lo que se sale de lo normal, las últimas actualizaciones y los 15 indicadores, con un botón por bloque;
- **la página Indicadores**, con los 15 a la vez, por bloques;
- **una ficha por indicador**, con su último dato, su gráfico desde 2000 y su comparación con las crisis de 2008, 2012 y 2020;
- los avisos sobre los datos, una tabla con todos los periodos y la fuente de cada uno.

Qué significa cada dato está en el [contrato de la API](docs/api/contrato-indicadores.md). Cómo son la portada y la ficha de cada indicador está en la [especificación de las pantallas](docs/diseno/especificacion-pantallas.md). El semáforo y el panel con usuario aún no están en la web.

## API publicada

La API está desplegada en Render, en el plan gratuito (ver [ADR-001](docs/adr/ADR-001-despliegue.md)):

- Estado del servicio: <https://observatorio-pensiones-api.onrender.com/health>
- Documentación interactiva: <https://observatorio-pensiones-api.onrender.com/docs>
- Indicadores: `GET /indicators` (la lista de los 18) y `GET /indicators/{id}`; la serie de su cifra principal: `GET /indicators/{id}/main-series`; qué destaca la portada: `GET /front-page`; qué indicadores están bien o mal y cuáles van a mejor o a peor: `GET /situation`. Según el [contrato](docs/api/contrato-indicadores.md)

La URL conserva el nombre anterior del proyecto (ver [ADR-005](docs/adr/ADR-005-cambio-de-producto.md)).

> **Aviso:** en el plan gratuito, el servicio se duerme tras 15 minutos sin recibir visitas y tarda alrededor de un minuto en despertar. Si la primera carga tarda, espera y vuelve a cargar la página.

## Frontend publicado

El frontend está publicado como sitio estático en Render (ver [ADR-008](docs/adr/ADR-008-frontend.md)): <https://observador-coyuntura.onrender.com>

## Variables de entorno en Render

Los valores se guardan en el panel de Render, nunca en el repositorio.

| Servicio | Variable | Para qué sirve |
| --- | --- | --- |
| API | `DATABASE_URL` | Cadena de conexión a Neon con el usuario de solo lectura ([ADR-013](docs/adr/ADR-013-acceso-a-datos-y-migraciones.md#seguimiento--2026-12-26-conexión-de-la-api)). **Es secreta.** Sin ella, la API arranca, pero responde 503 al pedir datos |
| API | `CORS_ALLOWED_ORIGINS` | Direcciones web que pueden llamar a la API desde el navegador |
| Web | `VITE_API_BASE_URL` | Dirección de la API. Queda escrita en la web al compilarla: es pública, y cambiarla exige volver a compilar |

El formato de las dos últimas está en el [contrato](docs/api/contrato-indicadores.md#conexión-entre-la-pantalla-y-la-api). La web tiene además `SKIP_INSTALL_DEPS` ([ADR-008](docs/adr/ADR-008-frontend.md#una-sola-instalación-de-dependencias)).

### Regla de rutas de la web

Las fichas tienen dirección propia (`/indicadores/pib`), pero la web publicada es un solo `index.html`. Sin esta regla, recargar una ficha da 404. Se configura en el panel de Render, en el sitio estático, pestaña **Redirects/Rewrites** ([ADR-017](docs/adr/ADR-017-rutas-del-frontend.md#configuración-en-render)):

| Source | Destination | Action |
| --- | --- | --- |
| `/*` | `/index.html` | Rewrite |

## API en local

Necesita [uv](https://docs.astral.sh/uv/) y PostgreSQL 18 ([ADR-009](docs/adr/ADR-009-base-de-datos.md)), con una base `observatorio_dev` cuyo dueño sea el rol `observatorio`.

1. Crea el fichero `backend/.env`, que Git ignora, con tu contraseña en lugar de `CONTRASEÑA`:

   ```ini
   DATABASE_URL=postgresql+psycopg://observatorio:CONTRASEÑA@localhost:5432/observatorio_dev
   CORS_ALLOWED_ORIGINS=http://localhost:5173
   ```

2. Desde la carpeta `backend/`, instala las dependencias, crea las tablas y descarga los datos de las fuentes oficiales:

   ```
   uv sync
   uv run --env-file .env alembic upgrade head
   uv run --env-file .env python -m observatorio.ingestion
   ```

3. Arranca la API:

   ```
   uv run --env-file .env uvicorn observatorio.api.main:app --reload
   ```

Queda en <http://127.0.0.1:8000/health>, con la documentación interactiva en <http://127.0.0.1:8000/docs>.

## Frontend en local

El frontend es un sitio estático en TypeScript con React y Vite ([ADR-008](docs/adr/ADR-008-frontend.md)). Necesita Node 26 y npm 11.10 o posterior ([ADR-011](docs/adr/ADR-011-frontend-npm-node-ci.md)).

Para ver los datos de la API local, arráncala antes (apartado anterior) y crea el fichero `frontend/.env`, que Git ignora, con esta línea:

```ini
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Sin esa variable, la pantalla muestra «Datos no disponibles». Los comandos se ejecutan desde la carpeta `frontend/`:

| Para qué | Comando |
| --- | --- |
| Instalar las dependencias | `npm ci` |
| Arrancar en local (<http://localhost:5173>) | `npm run dev` |
| Linter, formato y tipos | `npm run lint`, `npm run format:check` y `npm run typecheck` |
| Pruebas | `npm test` |
| Compilar el sitio (en `dist/`) | `npm run build` |
| Auditoría de vulnerabilidades | `npm audit --audit-level=low` |

### Ejemplos con datos ficticios

Enseñan la web sin API ni base de datos. Solo tienen datos propios la tasa de paro, el PIB y las compraventas y, en «Cara a cara», también la confianza, la inflación y el bono; los demás repiten los de uno de ellos, así que sus cifras y unidades no tienen sentido. Una franja amarilla avisa de que los datos son ficticios. Tras `npm ci`, desde `frontend/`:

| Ejemplo | Comando | Dirección |
| --- | --- | --- |
| Respuesta completa, con avisos | `npm run dev:example` | <http://localhost:5174> |
| Último mes del paro sin dato | `npm run dev:example-no-data` | <http://localhost:5175> |

Se pueden abrir los dos a la vez. Cada uno usa siempre su puerto: si está ocupado, el comando falla.

## Aviso

Este proyecto tiene fines divulgativos y de aprendizaje. No es asesoramiento financiero, fiscal ni jurídico.

## Licencia

Distribuido bajo licencia MIT. Consulta el fichero [LICENSE](LICENSE).

La licencia MIT no cubre los datos de `backend/tests/fixtures/`: son respuestas reales de Eurostat, el INE y el Banco de España, y se rigen por las condiciones de cada fuente, recogidas en el [inventario de fuentes (§2.2)](docs/datos/inventario-fuentes.md#22-datos-comunes-por-organismo).
