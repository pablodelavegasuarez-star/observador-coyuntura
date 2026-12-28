# CLAUDE.md · Reglas del taller

## Contexto

Este repositorio es un proyecto de aprendizaje: un observador de coyuntura para seguir una posible recesión en España. Reúne indicadores adelantados y coincidentes de fuentes oficiales (Eurostat, INE y Banco de España), los compara con las crisis de 2008, 2011-2013 y 2020, los resume en un semáforo de señales y ofrece un panel personal con usuario. Lo construye Pablo, consultor de negocio sin experiencia en desarrollo. El objetivo es que él entienda el proceso de desarrollo y tenga criterio técnico, no que el código se escriba lo más rápido posible.

## Reglas de trabajo

1. **Plan antes que código.** Antes de modificar archivos, explica en pocas líneas qué vas a cambiar, en qué archivos y por qué. Espera mi aprobación.
2. **Cambios pequeños.** Un cambio por paso, que se pueda revisar en unos minutos.
3. **Explica lo que haces.** Tras cada cambio, resume qué hace en lenguaje de negocio y qué concepto técnico aplica. Céntrate en conceptos, decisiones y riesgos, no en sintaxis. Usa el término en inglés y en español la primera vez.
4. **Las tecnologías no se eligen solas.** No añadas lenguajes, frameworks, herramientas ni dependencias sin proponerlo antes, con alternativas y criterios. Las decisiones aprobadas se registran en `docs/adr/`.
5. **Git: rutina sin pedir permiso, riesgo con aprobación.** Los comandos rutinarios (crear rama, commits, push de la rama de trabajo, `gh pr create`) los ejecutas sin pedirme aprobación y me los resumes al final. Pídeme aprobación, explicando qué hace y qué cambia, solo para lo que reescribe historia compartida o puede perder trabajo (`push --force`, `reset --hard`, `--amend` sobre commits ya subidos, borrar ramas, rebase de ramas ya subidas) y para cualquier cosa que toque `main` directamente. Nunca hagas commits directos en `main`: todo entra por pull request. La fusión del pull request la pulso siempre yo.
6. **Pruebas siempre.** Toda funcionalidad nueva lleva pruebas. Si cambias un cálculo, primero escribe o actualiza la prueba que lo cubre.
7. **Tipos siempre.** Todo el código lleva anotaciones de tipo, y la comprobación de tipos forma parte de la integración continua.
8. **Nunca debilites la cadena de calidad** para que algo pase: no desactives pruebas, comprobaciones de tipos, reglas del linter, pasos de la integración continua ni avisos de seguridad sin explicármelo y sin mi aprobación.
9. **Cuando algo falle, no lo arregles directamente.** Dame primero una pista para que lo diagnostique yo; si te pido la solución, entonces sí. Excepción: fallos de mantenimiento técnico (dependencias, avisos de seguridad, Dependabot, CI rutinaria): explícame en dos líneas qué pasa y qué concepto hay detrás, propón la solución y espera mi aprobación.
10. **Secretos fuera del código.** Contraseñas, claves y cadenas de conexión van en variables de entorno (fichero `.env`, nunca versionado), nunca en el repositorio ni en el chat.
11. **Indicadores con metodología oficial.** Cada indicador y cada regla del semáforo siguen la metodología oficial de su fuente (Eurostat, INE, Banco de España), citada. Si no estás seguro, dilo y no lo inventes.
12. **Datos ficticios.** Nunca uses datos personales reales en pruebas ni ejemplos.
13. **Idioma.** Código, nombres y mensajes de commit en inglés. Documentación (README, ADR, metodología) en español. Conmigo hablas en español.
14. **Pregunta antes de suponer.** Si falta un dato, una regla o una decisión, pregúntame o márcalo como pendiente. No rellenes huecos por tu cuenta.
15. **Verificar antes de afirmar.** Antes de afirmar cómo funciona una herramienta o un servicio, compruébalo en su documentación oficial y cita la página. Si no está documentado, dilo.
16. **GitHub Actions seguras.** Las acciones se fijan por el hash completo del commit, con la versión en un comentario, y cada workflow declara los permisos mínimos que necesita.
17. **Mínimo privilegio.** Todo token, clave o acceso se crea con el alcance y la duración mínimos que requiere la tarea.
18. **Nada provisional.** No se toman atajos para ver un resultado antes: cada pieza se construye como en la versión final.

## Arquitectura

Las capas, las carpetas y la regla de dependencias están fijadas en el [ADR-006](docs/adr/ADR-006-estructura-del-sistema.md): monolito modular y monorepo (`backend/` y `frontend/`). El paquete `observatorio` tiene cuatro módulos: `ingestion/`, `storage/`, `analytics/` y `api/`. La base de datos es PostgreSQL en todos los entornos, también en local ([ADR-009](docs/adr/ADR-009-base-de-datos.md)). Principios que rigen:

- Separación por capas: ingesta de datos, almacenamiento, cálculos (transformaciones, comparación histórica y semáforo), API y frontend.
- Regla de dependencias (ADR-006): `analytics` no importa nada de `ingestion`, `storage` ni `api`; `api` depende de `analytics` y `storage`; `ingestion` depende de `storage`.
- La capa de cálculos (`analytics`) es pura: no depende de la API, la base de datos ni la interfaz, y se prueba sola.
- El frontend no calcula nada: pide resultados a la API a través de su contrato OpenAPI.
- La API no guarda estado propio; toda la configuración va en variables de entorno (ver `docs/adr/`).

## Comandos habituales

### Backend

Se ejecutan desde la carpeta `backend/`. `uv run` usa siempre el entorno y las versiones fijadas en `uv.lock`.

| Para qué | Comando |
| --- | --- |
| Instalar o sincronizar dependencias | `uv sync` |
| Linter (revisión de estilo y errores) | `uv run ruff check .` |
| Comprobar el formato | `uv run ruff format --check .` |
| Aplicar el formato | `uv run ruff format .` |
| Comprobación de tipos | `uv run mypy` |
| Regla de dependencias entre capas (ADR-006) | `uv run lint-imports` |
| Pruebas (necesitan `TEST_DATABASE_URL` en `.env`) | `uv run --env-file .env pytest` |
| Aplicar las migraciones a la base local (`DATABASE_URL`) | `uv run --env-file .env alembic upgrade head` |
| Ver en qué migración está la base local | `uv run --env-file .env alembic current` |
| Comprobar que los modelos y las migraciones coinciden | `uv run --env-file .env alembic check` |
| Auditoría de vulnerabilidades | `uv run pip-audit` |
| Arrancar la API en local (`DATABASE_URL` y `CORS_ALLOWED_ORIGINS`) | `uv run --env-file .env uvicorn observatorio.api.main:app --reload` |
| Ejecutar la ingesta a mano contra la base local (`DATABASE_URL`) | `uv run --env-file .env python -m observatorio.ingestion` |
| Escribir `docs/api/openapi.json` desde la API (sin base de datos) | `uv run python -m observatorio.api.openapi` |

La ingesta descarga las series de `src/observatorio/ingestion/catalogue.toml`, escribe en el registro lo que inserta, revisa y borra, y termina con código 1 si falla alguna serie ([ADR-014](docs/adr/ADR-014-ingesta-programada.md)).

Con la API arrancada: <http://127.0.0.1:8000/health> y documentación interactiva en <http://127.0.0.1:8000/docs>. Sin `DATABASE_URL`, la API arranca y `/health` responde bien, pero los datos dan 503.

`.env` (nunca versionado) tiene, además de `CORS_ALLOWED_ORIGINS` ([README](README.md#api-en-local)), dos cadenas de conexión: `DATABASE_URL` (base de desarrollo, `observatorio_dev`) y `TEST_DATABASE_URL` (base de pruebas, `observatorio_test`). Las pruebas solo usan `TEST_DATABASE_URL`: fallan si falta y se niegan a ejecutarse si el host no es local o el nombre de la base no termina en `_test` ([ADR-009](docs/adr/ADR-009-base-de-datos.md)).

Preparar la base de pruebas (una sola vez, como usuario `postgres`):

```
psql -U postgres -h localhost -c "CREATE DATABASE observatorio_test OWNER observatorio;"
```

y añadir a `backend/.env` la línea `TEST_DATABASE_URL=`, con la misma cadena que `DATABASE_URL` pero terminada en `/observatorio_test`.

Ver las tablas con psql (pide la contraseña del rol `observatorio`):

```
psql -U observatorio -h localhost -d observatorio_dev -c "\dt" -c "\d series" -c "\d observations"
```

### Frontend

Se ejecutan desde la carpeta `frontend/`, con Node 26 (fijado en `frontend/.node-version`) y npm 11.10 o posterior. `frontend/.npmrc` aplica la cuarentena de 7 días y desactiva los scripts de instalación ([ADR-011](docs/adr/ADR-011-frontend-npm-node-ci.md)).

| Para qué | Comando |
| --- | --- |
| Instalar exactamente lo que fija `package-lock.json` | `npm ci` |
| Añadir una dependencia (pasa por la cuarentena) | `npm install <paquete>` (o `--save-dev`) |
| Linter (ESLint) | `npm run lint` |
| Comprobar el formato (Prettier) | `npm run format:check` |
| Aplicar el formato | `npm run format` |
| Comprobación de tipos (TypeScript) | `npm run typecheck` |
| Generar los tipos de la API desde `docs/api/openapi.json` | `npm run api-types` |
| Comprobar que esos tipos están al día | `npm run api-types:check` |
| Pruebas (Vitest) | `npm test` |
| Compilación del sitio estático (en `dist/`) | `npm run build` |
| Auditoría de vulnerabilidades | `npm audit --audit-level=low` |
| Arrancar el frontend en local | `npm run dev` |
| Servir en local la compilación de `dist/` | `npm run preview` |

Si cambia el contrato de la API, se regeneran los dos ficheros, en este orden: `openapi.json` (backend) y `src/api/schema.ts` (frontend). Ninguno se edita a mano ([ADR-016](docs/adr/ADR-016-tipos-del-contrato.md)).

Con el frontend arrancado: <http://localhost:5173>. Para que muestre datos hace falta `VITE_API_BASE_URL` en `frontend/.env`; para verlo sin API, los dos ejemplos ficticios ([README](README.md#frontend-en-local)).

GitHub CLI (`gh` 2.103.3, desde la raíz del repositorio): `gh pr create`, `gh pr checks <número>` y `gh run view <id> --log-failed`. Usa un token limitado a este repositorio (pull requests y lectura de Actions) que caduca el 2027-02-16; los `git push` siguen usando las credenciales de Git.

(Se completará en la semana 2.)
