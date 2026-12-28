# ADR-017 · Rutas del frontend: wouter

- **Estado:** aceptada
- **Fecha:** 2026-12-28
- **Decide:** Pablo (bloque 6)
- **Revisar:** si wouter deja de publicar versiones o no admite una versión nueva de React, o si las rutas tienen que cargar datos.

## Contexto

La web pasa de una pantalla a varias: una ficha por indicador, el índice y las pestañas que vendrán. Cada una necesita su dirección, para enlazarla y volver atrás ([especificación de las pantallas, §3](../diseno/especificacion-pantallas.md#3-navegación)). El sitio es estático ([ADR-008](ADR-008-frontend.md)): las rutas las resuelve el navegador (*client-side routing*).

Hace falta: enlaces sin recargar la página, leer la dirección y `?grupo=`, y que funcione el botón de volver.

## Opciones consideradas

| Criterio | A · wouter 3.13.0 | B · React Router 8.5.5 | C · TanStack Router 1.172.1 | D · Código propio |
| --- | --- | --- | --- | --- |
| Cubre lo que hace falta | Sí | Sí | Sí | Sí, escribiéndolo |
| Peso añadido (gzip) | 2,7 kB | 14 kB | Sin medir | Mínimo |
| Dependencias directas | 2 | 2 | 3 | 0 |
| Qué más aporta | Nada | Carga de datos; la más usada y documentada | Rutas con tipos | Nada |
| En contra | Un solo mantenedor | Pesa más, y lo que añade no se usa | No compensa con cuatro rutas | Mantener a mano el historial y los enlaces |
| Licencia | Unlicense | MIT | MIT | — |

El peso se midió el 2026-12-28, compilando con Vite una página mínima con y sin cada librería. Versiones, dependencias y licencias: registro de npm, el mismo día.

## Decisión

**Opción A: wouter 3.13.0.** Cubre todo lo necesario con el menor peso. Supera la cuarentena ([ADR-011](ADR-011-frontend-npm-node-ci.md)) y `npm audit` no da avisos.

## Consecuencias

- **Riesgo: la mantiene una sola persona.** npm lista un único mantenedor. Si la abandona, dejarían de llegar correcciones.
- **Cambiarla sería barato.** Solo se usan `Link`, `useLocation` y `useSearch`. Qué muestra cada dirección está en código propio, [`pages.ts`](../../frontend/src/pages.ts), que no depende de la librería.
- El título de la pestaña y el foco al cambiar de página son código propio: la librería no se ocupa.
- **Límite conocido:** al volver atrás a otra página, la posición solo se recupera si la página ya tiene su altura. Como los datos se vuelven a pedir, normalmente se empieza arriba.

### Configuración en Render

Una dirección como `/indicadores/pib` no es un fichero, y sin configurar nada daba 404 (comprobado el 2026-12-28 en la web publicada). Se arregla con una regla en el panel, pestaña «Redirects/Rewrites»: Source `/*`, Destination `/index.html`, Action `Rewrite` ([Render · Using Client-Side Routing](https://render.com/docs/deploy-create-react-app)).

**Pablo la puso el 2026-12-28 y funcionó sin volver a desplegar.** La documentación no dice si hace falta. Comprobado ese día en la web publicada:

| Se pide | Responde |
| --- | --- |
| `/indicadores/pib` | 200, con `index.html` |
| Una dirección que no existe, sin extensión | 200, con `index.html`: el código no es 404 aunque se vea «Página no encontrada» |
| Un fichero que existe (`/favicon.svg`) | 200, con el fichero |
| Un `.js`, `.css` o `.png` que no existe | 404: la regla no se aplica |

- **Ficheros que existen:** «Render does not apply redirect or rewrite rules to a path if a resource exists at that path» ([Render · Redirects and Rewrites](https://render.com/docs/redirects-rewrites)).
- **Ficheros que no existen:** el 404 no está documentado, así que no contamos con él.
- **Quien tiene la web abierta mientras se publica otra versión** puede pedir el fichero del gráfico con el nombre antiguo, porque se descarga aparte. Responda la web 404 o `index.html`, el resultado es el mismo: la ficha sigue visible y ofrece recargar la página, que trae los nombres nuevos.
- **Sin comprobar:** si las copias de prueba heredan la regla. No está documentado.
