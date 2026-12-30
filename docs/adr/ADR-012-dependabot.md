# ADR-012 · Dependabot para mantener las dependencias

- **Estado:** aceptada
- **Fecha:** 2026-11-24
- **Decide:** Pablo
- **Revisar:** tras el primer PR de Dependabot de cada ecosistema (ver «Pendiente»), cuando el frontend tenga variables sensibles o si los PR mensuales resultan demasiado grandes para revisarlos.

## Contexto

El proyecto tiene tres cadenas de dependencias:

- Python con uv, en `backend/` ([ADR-002](ADR-002-framework-api.md));
- npm, en `frontend/` ([ADR-011](ADR-011-frontend-npm-node-ci.md));
- las acciones de GitHub de los workflows, fijadas por hash de commit con la versión en un comentario ([ADR-004](ADR-004-integracion-continua.md)).

Las tres tienen el lockfile o el hash fijados, así que nada se actualiza solo. Sin un mecanismo, las versiones envejecen y los parches de seguridad solo llegan si alguien los busca. Las dos cuarentenas de 7 días (`exclude-newer` en el [ADR-003](ADR-003-cuarentena-dependencias.md) y `min-release-age` en el [ADR-011](ADR-011-frontend-npm-node-ci.md)) protegen frente a versiones recién publicadas, pero no proponen actualizaciones.

## Opciones consideradas

| Opción | Descripción |
| --- | --- |
| A | **Dependabot**, integrado en GitHub y configurado con `.github/dependabot.yml` |
| B | **Renovate**, como aplicación alojada (Mend Renovate) o en una instancia propia ([Renovate · Running Renovate](https://docs.renovatebot.com/getting-started/running/)) |
| C | **Actualizar a mano**, revisando las versiones periódicamente |

## Criterios

| Criterio | A · Dependabot | B · Renovate | C · A mano |
| --- | --- | --- | --- |
| Herramientas y terceros | Ninguno nuevo: es parte de GitHub | Una aplicación de un tercero con acceso al repositorio, o una instancia propia que hay que alojar y mantener actualizada | Ninguno |
| Ecosistemas del proyecto | `uv`, `npm` y `github-actions` ([Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference)) | uv (`uv.lock`), npm y GitHub Actions, también fijadas por hash con comentario ([pep621](https://docs.renovatebot.com/modules/manager/pep621/), [npm](https://docs.renovatebot.com/modules/manager/npm/), [github-actions](https://docs.renovatebot.com/modules/manager/github-actions/)) | Todos, con esfuerzo |
| Espera coherente con la cuarentena | `cooldown` para las actualizaciones de versión | `minimumReleaseAge` ([configuration options](https://docs.renovatebot.com/configuration-options/#minimumreleaseage)) | Depende de la disciplina |
| Avisos de seguridad | Alertas y actualizaciones de seguridad nativas de GitHub | Tiene alertas de vulnerabilidades; no se ha verificado cómo interactúan con `minimumReleaseAge` | Ninguno automático |
| Flexibilidad de configuración | Suficiente para este proyecto | Mayor | — |
| Valor de aprendizaje | Muy extendido en GitHub | Muy extendido | Bajo |
| Esfuerzo continuo | Revisar un PR al mes por ecosistema | Igual que A | Alto y fácil de olvidar |

## Decisión

**Opción A: Dependabot**, configurado en `.github/dependabot.yml`:

- **Ecosistemas:** `uv` en `/backend`, `npm` en `/frontend` y `github-actions` en `/`. Para las acciones, la documentación indica usar `/`: Dependabot busca en `/.github/workflows`.
- **Frecuencia mensual** (`schedule.interval: monthly`).
- **Un solo PR por ecosistema:** un grupo con `patterns: ["*"]`. Sin `applies-to`, el grupo solo se aplica a las actualizaciones de versión: «When undefined, defaults to version updates».
- **`cooldown.default-days: 7`** en los tres ecosistemas, coherente con `exclude-newer` (ADR-003) y `min-release-age` (ADR-011).

Motivos:

1. No añade ningún tercero ni ninguna infraestructura: es parte de GitHub, como la CI ([ADR-004](ADR-004-integracion-continua.md)).
2. Cubre los tres ecosistemas y admite una espera de 7 días como la de las cuarentenas.
3. Renovate es más flexible, pero esa flexibilidad no hace falta hoy, y su versión alojada es una aplicación de terceros con acceso al repositorio.
4. Actualizar a mano depende de acordarse y no avisa de las vulnerabilidades.

## Relación con el procedimiento de excepción del ADR-003

**El cooldown no retrasa las actualizaciones de seguridad.** La documentación lo dice dos veces: «The `cooldown` option is only available for *version* updates, not *security* updates», y del cooldown de 3 días que se aplica por defecto, «This default cooldown does not apply to security updates» ([Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference), `cooldown`).

Por tanto, un PR de seguridad puede proponer una versión con menos de 7 días. En npm saltaría `min-release-age` sin dejar rastro en `.npmrc`. En uv, `exclude-newer` podría impedir resolverla.

**Decisión de Pablo:** un PR de seguridad de Dependabot cuenta como **solicitud de excepción** del procedimiento del [ADR-003](ADR-003-cuarentena-dependencias.md):

1. **Decide Pablo.** Ningún PR de seguridad se fusiona sin su aprobación explícita.
2. **Si lo aprueba, se añade al mismo PR la exención solo para el paquete afectado**, con un comentario que indique el identificador de la vulnerabilidad, la fecha y la versión:
   - backend: `exclude-newer-package` en `backend/pyproject.toml`;
   - frontend: `min-release-age-exclude` en `frontend/.npmrc` ([ADR-011](ADR-011-frontend-npm-node-ci.md)).
3. **Se retira** en un PR nuevo cuando la versión supera los 7 días de antigüedad.

Así, el procedimiento es el mismo venga el parche de Dependabot o de una revisión manual.

**Las actualizaciones de seguridad agrupadas quedan desactivadas**, por coherencia con lo anterior: cada excepción se decide paquete a paquete.

## Consecuencias

- **Un PR al mes por ecosistema**, como máximo tres. Cada uno pasa la CI completa y la revisión de Pablo, como cualquier otro PR.
- **Los PR de Dependabot se ejecutan con permisos reducidos:** GitHub los trata como si vinieran de un fork, con un `GITHUB_TOKEN` de solo lectura y sin acceso a los secretos de Actions ([Troubleshooting Dependabot on GitHub Actions](https://docs.github.com/en/code-security/dependabot/troubleshooting-dependabot/troubleshooting-dependabot-on-github-actions)). El workflow ya solo pide `contents: read`.
- **Acciones fijadas por hash:**
  - Dependabot las actualiza y mantiene el comentario de versión si está en la misma línea: «Dependabot updates the version documentation of GitHub Actions when the comment is on the same line» ([Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use)).
  - **No reciben alertas de seguridad:** Dependabot «will not create alerts for actions pinned to SHA values» (misma página). Sin alertas no hay actualizaciones de seguridad, así que las acciones solo se actualizan con el PR mensual de versión.
  - Es un coste asumido de fijar por hash (ADR-004).
- **Lo que Dependabot no actualiza:**
  - la versión de uv fijada en el workflow (0.13.9, ADR-004);
  - la línea de Node de `frontend/.node-version` (ADR-011);
  - la imagen de PostgreSQL del contenedor de servicio de `backend-checks`, fijada por digest (ADR-009). El ecosistema `github-actions` solo cubre las acciones y los workflows reutilizables: «references to actions in a repository's workflow.yml file and reusable workflows used inside workflows» ([Keeping your actions up to date with Dependabot](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/keeping-your-actions-up-to-date-with-dependabot)). El ecosistema `docker` documenta Dockerfiles, manifiestos de Kubernetes y charts de Helm, no los `services:` de los workflows ([Supported ecosystems and repositories](https://docs.github.com/en/code-security/dependabot/ecosystems-supported-by-dependabot/supported-ecosystems-and-repositories), «Docker»). Consultado el 2026-12-14: como no está documentado, se trata como no cubierto.

  Siguen siendo cambios manuales y deliberados.
- **Los PR de Dependabot no compilan copia de prueba en Render:** las copias están en modo Manual ([ADR-008](ADR-008-frontend.md), «Seguimiento»).
- **Revisión del lockfile:** los locks que genere Dependabot se revisan en el PR, como cualquier otro cambio del lock (ADR-011).
- **Alertas y actualizaciones de seguridad:** se activan en los ajustes del repositorio, no en este fichero. Las activa Pablo.

## Seguimiento

### Ajustes del repositorio

Las alertas de malware están activadas y la regla preset de auto-triaje está desactivada. Lo comprobó Pablo en la configuración del repositorio el 2026-12-02.

### Primera tanda de PR de versión

- El 2026-11-24 Dependabot abrió el #16 (npm: `typescript` de 6.0.3 a 7.0.2) y el #17 (uv: 3 actualizaciones). El 2026-12-01 los cerró y los sustituyó por el #20 (npm: 4 actualizaciones) y el #19 (uv: 4 actualizaciones). El cooldown de 7 días se respetó.
- **La versión mayor de TypeScript es incompatible.** `typescript-eslint` 8.74.0 exige `typescript ">=4.8.4 <6.1.0"`, así que `npm ci` falla con `ERESOLVE` y el grupo entero queda bloqueado (#20, ejecución 46753129090). El #20 se cerró. Su sustituto, el #26 (9 actualizaciones, de nuevo con TypeScript 7.0.2), falló igual (ejecución 49362345442) y se cerró con un comentario que explica la incompatibilidad. Se retomará cuando `typescript-eslint` admita TypeScript 7.

### Caso cross-spawn

- El parche salió el 2026-11-28: cross-spawn 7.1.0 y 7.1.1. La versión 7.1.2, que corrige un error, salió el 2026-11-29.
- `npm audit` lo detectó en la CI desde el 2026-12-01 (ejecución 46752954127, GHSA-ghv9-86vm-4v8m, crítico). Más tarde se añadieron GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f.
- Dependabot abrió el PR de seguridad #23 (a 7.1.2) el 2026-12-11.
- Se esperó a que la versión superase la cuarentena de 7 días, sin aplicar el procedimiento de excepción del ADR-003.

### Bloqueo cruzado de los PR de seguridad

- Los PR #21 (filelock 4.3.0), #22 (minimatch 11.0.10) y #23 (cross-spawn 7.1.2) arreglaban un paquete cada uno. Pero `pip-audit` y `npm audit` revisan el lockfile entero, así que cada PR suspendía por los avisos que arreglaban los otros. Por ejemplo, el #23 falló en `pip-audit` por filelock 4.2.10 y en `npm audit` por minimatch 11.0.9 (ejecución 48726395515).
- Se resolvió con el PR combinado #24, fusionado el 2026-12-14, que sube los tres paquetes a las mismas versiones, sin excepciones a la cuarentena:
  - backend: `uv lock --upgrade-package "filelock==4.3.0"`;
  - frontend: `npm update cross-spawn minimatch --before=2026-12-01`. `--before` endurece la cuarentena solo en esa orden y fija minimatch 11.0.10 en vez de 11.0.11.
- **Decisión de Pablo:** se mantienen desactivadas las actualizaciones de seguridad agrupadas. Se reconsiderará si el bloqueo se repite.

### Dependabot cierra y sustituye sus PR por su cuenta

Al fusionarse el #24, Dependabot cerró él solo:

- el #21, el #22 y el #23, con el motivo «Looks like … is up-to-date now, so this is no longer needed»;
- el #19 y el #20, con el motivo «Looks like these dependencies are updatable in another way».

Después los sustituyó por el #25 (uv, 5 actualizaciones) y el #26 (npm, 9 actualizaciones). Este comportamiento no aparece en las páginas de la documentación de GitHub consultadas ([Managing pull requests for dependency updates](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/managing-pull-requests-for-dependency-updates), [Dependabot pull request comment commands](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-pull-request-comment-commands)). Se deja como comportamiento observado.

### Cambio de grupos: las versiones mayores, aparte

Para que una versión mayor incompatible no bloquee las menores y de parche, cada ecosistema de `.github/dependabot.yml` tiene ahora dos grupos:

- uno con `update-types: ["minor", "patch"]`, que conserva el nombre anterior (`uv-dependencies`, `npm-dependencies`, `github-actions`);
- otro con `update-types: ["major"]` (`uv-major`, `npm-major`, `github-actions-major`).

Respaldo en la documentación:

- `update-types`: «Limit the group to one or more semantic versioning levels. Supported values: `minor`, `patch`, and `major`» ([Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference), `groups`).
- El ejemplo «Individual pull requests for major updates and grouped for minor/patch updates» de [Optimizing the creation of pull requests for Dependabot version updates](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates/optimizing-pr-creation-version-updates) usa el mismo patrón. La diferencia es que allí las mayores van en PR individuales; aquí se agrupan en su propio PR.
- Si una dependencia encaja en varios grupos, «it's included in the first group that it matches» (options reference). Con `update-types` disjuntos no hay solapamiento.

Esto modifica la decisión «un solo PR por ecosistema»: ahora son **hasta dos PR al mes por ecosistema**, como máximo seis.

Que `cooldown` y `groups` se puedan combinar no está dicho expresamente en esas páginas. Se usan juntos desde el 2026-11-24 y el cooldown se ha respetado.

### Caso minimatch: primera excepción a la cuarentena

- **Aviso:** GHSA-p9q2-3w37-w9wr (moderado, denegación de servicio por consumo de CPU), publicado el 2026-12-30. Afecta a minimatch desde la 11.0.0 hasta la 11.0.24 y se corrige en la 11.0.25. El proyecto tenía la 11.0.10, que solo usan herramientas de desarrollo (`eslint` y `typescript-eslint`). `npm audit` ponía en rojo `frontend-checks`, también en PR sin relación con el aviso, como el #62.
- **Por qué hizo falta la excepción:** minimatch 11.0.25 se publicó el 2026-12-25 y exige `@isaacs/nonrecursive-glob-match` 1.1.13 o posterior, publicada el mismo día. Las dos estaban en cuarentena.
- **Decisión de Pablo (2026-12-30):** excepción con el procedimiento del [ADR-003](ADR-003-cuarentena-dependencias.md), solo para esos dos paquetes, con `min-release-age-exclude` en `frontend/.npmrc`.
- **Versiones que cambian en `package-lock.json`:**
  - minimatch, de 11.0.10 a 11.0.25 (excepción);
  - `@isaacs/nonrecursive-glob-match`, de 1.1.0 a 1.1.13 (excepción);
  - brace-expansion, de 5.0.13 a 5.1.6 (la exige minimatch 11.0.25; ya había superado la cuarentena).
- **La exención es por nombre, no por versión:** según la ayuda de npm 11.20.0, un paquete exento «can always resolve to its newest version». Con `npm update` habrían podido entrar versiones aún más recientes. Para fijar las aprobadas, se instalaron con su versión exacta (`npm install --package-lock-only --save-dev --save-exact`) y después se quitaron como dependencias directas (`npm uninstall --package-lock-only`). `package.json` queda igual y el lock conserva esas versiones.
- **Retirada:** a partir del 2027-01-02, en un PR nuevo que borre la exención de `frontend/.npmrc` y compruebe que el lock no cambia. Hasta entonces, no se actualizan esos dos paquetes.

## Pendiente

- **Compatibilidad del `uv.lock` de Dependabot: resuelto el 2026-12-14.** La tabla de ecosistemas de GitHub indica uv «v0.11», y el proyecto usa uv 0.13.9. El `uv.lock` que generó Dependabot en el #25 pasó el paso `uv sync --locked` de `backend-checks` en la CI (ejecución 49362244035, commit `dbb29c4`), así que el lock es compatible con la versión de uv del proyecto.
- **Configuración del proyecto al regenerar los locks.** No se ha verificado en la documentación de GitHub si Dependabot respeta `exclude-newer` (`backend/pyproject.toml`), `min-release-age` ni `ignore-scripts` (`frontend/.npmrc`). El `cooldown` cubre la espera en las actualizaciones de versión con independencia de ello. Se comprobará en el primer PR de cada ecosistema.
