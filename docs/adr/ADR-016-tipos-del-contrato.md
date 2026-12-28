# ADR-016 · Tipos del frontend generados desde el contrato

- **Estado:** aceptada
- **Fecha:** 2026-12-28
- **Decide:** Pablo (bloque 6)
- **Revisar:** ver «Cuándo cambiar de herramienta».

## Contexto

El frontend solo habla con la API a través de su contrato OpenAPI ([ADR-006](ADR-006-estructura-del-sistema.md)), pero la forma de los datos estaba escrita a mano en TypeScript. Si la API cambiaba un campo, los tipos no avisaban. Con 18 indicadores, mantener esa copia a mano es más trabajo y más riesgo.

Hay que decidir con qué se generan esos tipos. Las tres herramientas se probaron en una copia el 2026-12-28, con TypeScript 6.0.3 y la cuarentena activa.

## Opciones consideradas

| Criterio | A · openapi-typescript 7.13.0 | B · @hey-api/openapi-ts 0.99.0 | C · json-schema-to-typescript 16.0.0 |
| --- | --- | --- | --- |
| Mantenimiento | «openapi-typescript is in maintenance mode and won't be getting any more updates. Please migrate to another project» ([issue 2874](https://github.com/openapi-ts/openapi-typescript/issues/2874), 2026-09-19) | Última publicación en npm: una versión previa, del 2026-09-30 | Con cambios el mismo 2026-12-28 ([repositorio](https://github.com/bcherny/json-schema-to-typescript)). Un solo mantenedor en npm |
| TypeScript 6 | No lo declara (`^5.x`): npm falla con `ERESOLVE` sin un `override` | Lo declara | No depende de TypeScript |
| `npm audit` | 0 avisos, con el `override` | 6 paquetes afectados: fija una versión de cross-spawn con un aviso [crítico en Windows](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) y otra de js-yaml con uno [alto](https://github.com/advisories/GHSA-52cp-r559-cp3m). Con tres `overrides`, 0 | 0 avisos, sin `overrides` |
| Qué lee | OpenAPI | OpenAPI | JSON Schema: hace falta un script propio |
| Genera las rutas | Sí | No se probó | No, solo los modelos |
| Licencia | MIT | MIT | MIT |

## Decisión

**Opción C: json-schema-to-typescript 16**, como dependencia de desarrollo.

1. Se mantiene y no necesita excepciones en `package.json`. A está abandonada, y B exige tres `overrides` por avisos de seguridad.
2. No generar las rutas no nos afecta: la pantalla llama a una sola dirección.
3. Se usa la 16 porque la 17 se publicó el 2026-12-25 y está en cuarentena ([ADR-011](ADR-011-frontend-npm-node-ci.md)).

Cómo funciona:

| Pieza | Sale de | Quién comprueba que coincide |
| --- | --- | --- |
| `docs/api/openapi.json` | La API, con `python -m observatorio.api.openapi`. No necesita base de datos ni red | `backend-checks`: `test_openapi_document.py` |
| `frontend/src/api/schema.ts` | El fichero anterior, con `npm run api-types` | `frontend-checks`: `npm run api-types:check` |
| Tipos de la pantalla (`indicator.ts`; hasta el 2026-12-28, `unemploymentRate.ts`) | `schema.ts` | `frontend-checks`: `npm run typecheck` |

Los dos ficheros generados se guardan en el repositorio y nunca se editan a mano. Así, cada pull request enseña qué cambia en el contrato.

## Consecuencias

- **Quitar o renombrar un campo que usa la pantalla no llega a producción:** la CI falla, y Render solo despliega si pasa ([ADR-008](ADR-008-frontend.md)). `npm run build` por sí solo no comprueba los tipos.
- **La validación al recibir los datos se mantiene.** Los tipos desaparecen al compilar y no ven lo que llega de verdad. Tampoco recogen reglas como «un decimal» o «meses sin saltos». TypeScript no revisa los nombres de campo dentro de esa validación: los cubren las pruebas con los ejemplos del contrato.
- **Aceptamos mantener un script propio** (`frontend/scripts/`), que adapta OpenAPI a JSON Schema:
  - Cambia las referencias a `#/definitions/` y falla si encuentra una que no apunta a un modelo.
  - Quita los títulos que Pydantic pone a cada campo, porque cada uno generaría un tipo suelto (`Unit1`, `Unit2`…).
  - Trata los modelos como cerrados. Si no, TypeScript aceptaría cualquier nombre de campo en los que admiten campos de más, y un cambio de nombre pasaría sin avisar.
- **Tipos de Node:** el script usa unas pocas funciones de Node, declaradas a mano en `scripts/node.d.ts` para no añadir `@types/node`. Si algún script necesita más, se propondrá esa dependencia.
- **Actualizaciones:** una versión nueva de FastAPI, Pydantic, Prettier o la propia herramienta puede cambiar el texto generado sin que cambie la API. Ese pull request de Dependabot saldrá en rojo hasta que se regeneren los ficheros.

## Cuándo cambiar de herramienta

- Si json-schema-to-typescript deja de mantenerse.
- Si tiene un aviso de seguridad sin parche.
- Si la API usa un esquema que no sepa leer.

El cambio afecta a `frontend/scripts/`, `schema.ts` y los nombres que importa `unemploymentRate.ts`; los componentes no dependen de la herramienta.
