---
id: BRIEF-COMUN
type: doc
title: "La Senda: encargo común a todos los carriles"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-N, BRIEF-C, BRIEF-S, BRIEF-ORQUESTACION]
---

# BRIEF-COMUN — Encargo común a todos los carriles

Este texto se entrega a cada agente junto con el encargo de su carril y el número de ronda (R1, R2 o R3). Léelo entero antes de escribir código.

## 1. Qué estás construyendo

PerfectDay es un juego táctico por turnos en un monorepo TypeScript (pnpm). Vas a implementar una parte de **La Senda**, su modo roguelite de un jugador: una compañía de unidades recorre una senda de paradas generada con una semilla, encadena batallas contra la IA, arrastra heridas y cicatrices, gana galones y gasta provisiones. La senda dura varios días con sus noches: un reloj de la senda que no se para avanza al marchar, al combatir y al descansar, y la luz con la que empieza cada batalla (día, crepúsculo o noche) cambia los atributos de las unidades de los dos bandos.

Hay dos documentos que mandan:

| Documento | Qué fija |
|---|---|
| `okf/plan/ESP-008-la-senda-diseno.md` | El diseño de juego: qué pasa y con qué números iniciales |
| `okf/plan/ESP-009-la-senda-plan-de-implementacion.md` | El plan técnico: el contrato de tipos y funciones (§3), las reglas de generación y resolución (§4.6) y la tabla de tu ronda (§5) |

Si tu encargo y ellos se contradicen, o falta un dato que necesitas, **no elijas por tu cuenta**: sigue con las tareas que no dependan de ello y descríbelo en «Dudas abiertas» de tu informe. Solo te detienes del todo donde tu encargo lo dice de forma expresa.

## 2. Lee antes de empezar, en este orden

1. `okf/plan/ESP-009-la-senda-plan-de-implementacion.md` completo. El §3 (contrato), el §4 y la tabla de tu ronda en §5 son tu especificación.
2. `okf/plan/ESP-008-la-senda-diseno.md`, los apartados que cite tu encargo.
3. `decisions/INDEX.md` y las decisiones DEC-054 a DEC-061, más las que cite tu encargo.
4. `GLOSARIO.md`, la sección «La Senda»: usa esos términos exactos en código visible, textos y documentos. En particular: «encuentro» (no «suceso» ni «evento») para lo que ocurre en una encrucijada; «mal encuentro» para el que sale sin elegirlo; «reloj de la senda», «franja», «luz», «afinidad de luz», «marcha», «descanso», «plazo», «recargo del plazo» y «vigilia» para el tiempo; «reliquia», «pacto», «maldición» y «aflicción» para ventajas y penalizaciones; «provisiones» para el único recurso; y «jugador automático» para las políticas del simulador. Los nombres de la primera propuesta que el glosario recoge como sinónimos de «reloj de la senda» y de «recargo del plazo» ya no se usan. Los actos se llaman La Marca, El Paso y La Ciudadela: «alba» y «ocaso» son franjas, no actos.
5. El código existente que cite tu encargo. Léelo de verdad: tu trabajo debe parecerse al que ya hay.

## 3. Dónde trabajas

- Directorio de trabajo: el worktree que te indique la sesión principal, dentro de `/Users/miki/Desarrollo/GIT/.claude/worktrees/`. El proyecto es la carpeta `PerfectDay/` de ese worktree; todas las rutas de los encargos son relativas a ella.
- Rama: la que ya está activa en tu worktree. No cambies de rama ni crees otras.
- Ejecuta `pnpm install` en `PerfectDay/` al empezar, exista o no `node_modules`: el paquete `@perfectday/senda` es nuevo y hay que enlazarlo. No debe modificar `pnpm-lock.yaml`; si lo modifica y no eres el carril N en R1, deshaz ese cambio (`git checkout -- pnpm-lock.yaml`) y anótalo en tu informe.

## 4. Reglas que no admiten excepción

1. **No toques nada fuera de `PerfectDay/`.** El repositorio contiene otros proyectos con cambios sin confirmar que no son tuyos.
2. **Commits locales, nunca `git push`.** Usa `git add` con rutas concretas de `PerfectDay/`; nunca `git add -A` ni `git add .` desde la raíz del repositorio.
3. **No cambies `packages/rules-core`, `packages/protocol` ni `apps/server`.** Si crees que lo necesitas, detente y explícalo en tu informe.
4. **No cambies el comportamiento de los modos existentes** (práctica, hot-seat, reto diario, tutorial, puzles, en línea). Sus tests deben seguir en verde.
5. **Solo tocas los ficheros de tu carril** (lista en tu encargo). Si necesitas un cambio en un fichero de otro carril, no lo hagas: descríbelo en «Peticiones a otros carriles».
6. **Solo el carril N, y solo en R1, toca `package.json` y `pnpm-lock.yaml`.** Si necesitas una dependencia o un script nuevos, es una petición al carril N.
7. **No leas ni muestres `.env`.** No uses `PD_AUTH_FAKE=1` fuera de pruebas locales.
8. **No uses los puertos 5173 ni 2567**: son del entorno de Miki. Usa los de tu encargo.
9. **Nada de alcance extra.** Lo que no esté en la tabla de tu ronda no se implementa; si ves una mejora, anótala en «Propuestas».
10. **Sin `Math.random`, `Date.now` ni `new Date()` en lógica de juego.** «Lógica de juego» es todo `packages/senda` y todo lo que decide qué pasa en una senda: la semilla y la fecha llegan como parámetros. El reloj de la senda es un número del estado (`RunState.reloj`), no el reloj del sistema: nunca se deriva de la hora real. Quedan fuera las herramientas y la interfaz: `apps/sim` puede leer el reloj para fechar su informe (como `apps/sim/src/calibrate.ts`), el cliente puede sortear una semilla nueva y leer la fecha de hoy, y los ficheros `support.ts` de test fechan las evidencias.

## 5. Convenciones del proyecto

- **Idioma**: textos de interfaz, comentarios, documentos y mensajes de commit en español. Identificadores de código según el contrato de ESP-009 §3 (mezcla español e inglés tal como está escrito allí; no los renombres).
- **Estilo de código**: TypeScript estricto, funciones puras, `readonly` en tipos, errores como valores (`{ ok: false, code }`), sin clases salvo donde ya las hay. Referencias de estilo: `apps/client/src/game/dailyChallenge.ts` y `packages/ai/src/profiles.ts`.
- **Decisiones**: cada fichero que materializa una decisión lleva un comentario breve con su ID (`// DEC-055`). Si tomas una decisión de nivel medio o alto que no está registrada, no crees el fichero de decisión: descríbela en tu informe para que la registre la sesión principal.
- **Documentos `.md`**: frontmatter YAML del proyecto (`id`, `type`, `title`, `status`, `tags`, `relations`). Copia el de un fichero vecino del mismo tipo. `python3 tools/validate_okf.py` rechaza una relación o un enlace `[[ID]]` hacia un id que no existe.
- **Commits**: pequeños y con sentido propio, uno por tarea de tu tabla como mínimo. Mensaje: `PerfectDay La Senda R<ronda> carril <letra>: <qué>`.

### 5.1 Casos de test y evidencias

Esta es la convención real del proyecto; los ficheros citados la aplican.

| Regla | Detalle |
|---|---|
| Rango | Cada caso lleva un número del rango de tu carril y ronda (ESP-009 §1). Tu encargo dice qué caso cubre cada tarea. Los números que tu encargo marca «de reserva» no se usan salvo que la sesión principal te lo pida en las «Notas de esta ronda»; si te sobra algún otro, no lo uses para otra cosa |
| Un TC por bloque | Un TC es un `describe` de Vitest o un `test` de Playwright. Varios `it` del mismo `describe` comparten TC |
| Título | En Vitest, el título de **cada `it`** empieza por su `TC-NNN` (`it("TC-440 crea la compañía…")`): `tests/run_tests.py` lee el título del `it`, no el del `describe`. En Playwright, el título del `test` empieza por `TC-NNN`: `tests/e2e/evidence.ts` lanza un error si no |
| Camino de error | El título lleva `[alternativo]` tras el número (`TC-459 [alternativo] …`) y la definición lleva el tag `error-path`; el camino feliz, `happy-path` |
| Definición | `tests/cases/TC-NNN-<slug>.md`, copiando el formato de `tests/cases/TC-430-borrador-logica-pura.md`. `traces_to` apunta a su historia de usuario (HU-041 a HU-048) y a `ESP-009` (los casos del carril S, que no cubren una historia, a `REQ-075` y `ESP-009`); `implemented_by`, al fichero de test. Tags: `test`, `happy-path` o `error-path`, `nivel-unitario`, `nivel-integracion` o `nivel-e2e`, `ola-3`, `senda` |
| Evidencia en Vitest | `evidence("TC-NNN", "nombre.json", contenido)` de un `support.ts`: el de `packages/senda/test/support.ts` (lo crea el carril N en R1 copiando `packages/ai/test/support.ts`; el carril S lo reutiliza) o el de `apps/client/test/support.ts` (carril C) |
| Evidencia en Playwright | `import { expect, test } from "./evidence"` y `await evidencia(page, "paso")` en cada punto clave: al menos inicio, punto clave y fin |
| Dónde quedan | `tests/evidence/<fecha>/<TC>/`. La fecha es la del reloj **en UTC**. Si tu trabajo cruza la medianoche UTC, las evidencias quedan repartidas en dos carpetas: cita las dos en tu informe o vuelve a ejecutar los tests al final para tenerlas juntas |
| Cobertura | Cada historia de usuario que cubra tu carril en la ronda tiene al menos un caso de camino feliz y uno de camino de error **en el conjunto de las tres rondas** (entre los tres carriles; el carril N aporta los de error de las historias que en tu carril solo tengan camino feliz). Tu encargo ya los reparte: no añadas ni quites casos |

Un caso sin evidencia de ejecución no cuenta como probado.

## 6. Cómo trabajas

1. **Estado de partida.** Antes de tocar nada, ejecuta la verificación de §7 y anota el resultado en tu informe («Estado de partida»). Si algo falla ya en la rama recibida, no es tuyo: no lo arregles salvo que esté en tus ficheros, anótalo y sigue.
2. **Test antes que código.** No des por bueno un test que no has visto fallar cuando la funcionalidad no estaba, ni afirmes que algo funciona sin haberlo ejecutado.
3. **Un commit por tarea terminada**, con sus tests en verde. Así, si te quedas a medias, lo confirmado es utilizable.
4. **Si no puedes terminar** (se te acaba el contexto, un bloqueo que no es tuyo, una duda que te impide seguir): deja el árbol limpio (confirma lo que esté en verde y descarta lo demás con `git stash` o `git checkout`), y entrega el informe de §8 marcándolo como **parcial**, con qué tareas quedan, en qué punto exacto está la que dejaste a medias y qué necesita quien continúe.
5. **Tests inestables que no son tuyos.** Si falla un test que no has tocado, de un modo que no tiene relación con tus cambios, repítelo **una sola vez**. Si pasa, anótalo como «inestable» en tu informe con su nombre y no bloquea. Si vuelve a fallar, es un fallo real: informa con su salida. No desactives ni modifiques tests ajenos.
6. **Tests de rondas anteriores de tu carril.** Son tuyos: si el alcance nuevo los rompe, adáptalos conservando su TC. Si uno queda sin objeto, pon `status: obsoleto` en su definición, quita su test e infórmalo.
7. **No ocultes fallos.** Si algo falla y no lo puedes arreglar dentro de tu carril, informa del fallo con su salida.

## 7. Verificación obligatoria

Ejecuta en `PerfectDay/`, al empezar (estado de partida) y antes de dar nada por hecho, y pega el resultado real en tu informe:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
python3 tools/validate_okf.py
```

- `pnpm typecheck` recorre todos los paquetes con `pnpm -r typecheck`: un paquete nuevo necesita su script `typecheck`.
- `pnpm test` es `vitest run --testTimeout=60000`: un test que pueda tardar más lleva su propio `timeout`.
- Solo el carril C ejecuta además los E2E, con la orden y los puertos de su encargo. Los carriles N y S no tienen E2E.

## 8. Informe final

Tu último mensaje es un informe para la sesión principal, en español, con estos apartados y nada más. Si es parcial, dilo en la primera línea.

1. **Estado de partida**: resultado de la verificación antes de empezar.
2. **Hecho**: cada tarea de tu tabla con «hecha», «parcial» o «no hecha» y una línea de explicación.
3. **Commits**: hash corto y título de cada uno.
4. **Verificación**: la salida resumida de cada orden de §7 (número de tests, fallos con su mensaje) y los tests anotados como inestables.
5. **Casos de test**: IDs creados, nivel, y ruta de sus evidencias.
6. **Desviaciones del contrato o del diseño**: cuáles y por qué. Si no hay, dilo.
7. **Decisiones tomadas** que la sesión principal debe registrar.
8. **Peticiones a otros carriles**: cambios que necesitas en ficheros que no son tuyos.
9. **Propuestas**: mejoras fuera de alcance, sin implementar.
10. **Dudas abiertas** para Miki.
11. **Anexos del carril**: lo que tu encargo pida adjuntar (por ejemplo, la tabla final del informe de balance del carril S, o la lista de `data-testid` del carril C). Si tu encargo no pide nada, «ninguno».
