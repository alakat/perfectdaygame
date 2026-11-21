---
id: BRIEF-V2-ORQUESTACION
type: doc
title: "La Senda v2: guía de orquestación para la sesión orquestadora"
status: vigente
tags: [doc, plan, roguelite, agentes, orquestacion, la-senda]
relations:
  refines: [ESP-012]
  related: [ESP-010, ESP-011, ESP-009, BRIEF-V2-COMUN, BRIEF-V2-N, BRIEF-V2-A, BRIEF-V2-U, BRIEF-V2-C, BRIEF-V2-S]
---

# BRIEF-V2-ORQUESTACION — Guía para la sesión orquestadora

Eres la sesión que lanza a los agentes, revisa sus informes, fusiona y habla con Miki. No implementas tareas de carril. Sigue esta guía paso a paso; donde dice «para y pregunta a Miki», paras.

Convenciones:

- El repositorio git tiene su raíz en `/Users/miki/Desarrollo/GIT`; el proyecto es su carpeta `PerfectDay/`. Las órdenes `git` se ejecutan desde la raíz del worktree indicado y las de `pnpm` y `python3`, desde su `PerfectDay/`.
- `W` es `/Users/miki/Desarrollo/GIT/.claude/worktrees`. Integración: `W/senda-base`, rama `perfectday/senda`. **Rama de ronda**: `perfectday/senda2-r<n>` en `W/senda2-r<n>`; la creas al abrir cada ronda y es donde fusionas a los carriles. `perfectday/senda` solo recibe la fusión de cierre de cada ronda (ESP-012 §6.3.1).
- Carril y ronda van **siempre en minúsculas** en rutas y ramas. **Un worktree por rama, con el mismo sufijo**: la rama `perfectday/senda2-<c>-r<n>` vive en `W/senda2-<c>-r<n>` (`perfectday/senda2-n-r1` en `W/senda2-n-r1`, `perfectday/senda2-c-r2` en `W/senda2-c-r2`), y se crea desde la rama de ronda. **Toda rama nueva de un carril usa el siguiente sufijo libre** (vacío, `b`, `c`, `d`…): antes de crearla miras `git branch --list "perfectday/senda2-<c>-r<n>*"` y `git worktree list`, y tomas el primero para el que no exista ni la rama ni el worktree. Nunca das por supuesta una letra.
- «Verificación»: la de BRIEF-COMUN §7 (sin E2E). «Verificación completa»: esa más la batería E2E entera con los puertos de integración (5187 y 2587). «Verificación de núcleo» y «verificación de núcleo y simulador»: las de N y de S en R1 (ESP-012 §10.1).
- «Rojo permitido»: lo que las tablas de ESP-012 §6.3.1 dejan estar en rojo **en la rama de ronda** tras cada fusión. En `perfectday/senda` no hay más rojo que el conocido de TC-008, desde el commit de la tarea 0.8 hasta el cierre de R1 (ESP-012 §6.3.1, regla 1). No hay puente de compilación ni cuarentena de tests: ningún carril toca ni desactiva código o tests de otro.
- **R1 es secuencial** (decisión de Miki): un solo agente en marcha cada vez, en el orden A → U → N → S → C. En R2 y R3 hay pasos con varios agentes.
- Restricciones de seguridad: ESP-012 §13. Valen para ti igual que para los agentes.

## 1. Fase 0 — Antes de la ronda 1

Corresponde a ESP-012 §5. **No se lanza ningún agente hasta que las diez tareas estén hechas.** Esta sección es la fuente única del detalle de la fase 0; la tabla de ESP-012 §5 es su resumen.

| # | Tarea | Órdenes y detalle | Hecho cuando |
|---|---|---|---|
| 0.1 | Aprobación de Miki | Preséntale ESP-010 §0, ESP-011 §1 y ESP-012 §1 a §3. Pídele que responda lo que queda abierto de la tabla de ESP-012 §3 (P-01 y los valores de partida P-02, P-11, P-17 y P-18; el resto, incluidas P-19 a P-22, ya está resuelto). **Para y espera.** Anota en §7 de esta guía cada respuesta distinta de la opción por defecto | Miki dice «aprobado» |
| 0.2 | Decisiones DEC-065 a DEC-081 (sin la 070) | §1.1 | §1.1 |
| 0.3 | REQ y HU en los generadores | §1.2 | §1.2 |
| 0.4 | Glosario | ESP-012 §5, tarea 0.4. Al editar `GLOSARIO.md`, revisa que cada término nuevo de ESP-010 y ESP-011 tenga entrada | `grep -nE "pendiente de aprobación\|propuesta v2" GLOSARIO.md` vacío |
| 0.5 | Estado de las especificaciones | `status: vigente` en ESP-010, ESP-011, ESP-012 y en los ocho ficheros de `okf/plan/senda-v2/`; `related: [ESP-012]` en ESP-009; `okf/plan/INDEX.md` y `okf/plan/senda-v2/INDEX.md` al día | `python3 tools/validate_okf.py` con 0 errores |
| 0.6 y 0.7 | Semillas y migración de lo guardado | Ya están fijadas en BRIEF-COMUN §5.2 y BRIEF-C §6: solo comprueba que siguen ahí | — |
| 0.8 | Confirmar en git | ESP-012 §5, tarea 0.8: `git add` con las rutas concretas que lista (incluye `okf/plan/ESP-009-*.md`, que editaste en la 0.5, y `tools/gen_decisiones.py`, `tools/gen_requisitos.py` y `tools/gen_hu.py`) y `git commit` con la línea de atribución | `git status --short PerfectDay/okf PerfectDay/decisions PerfectDay/GLOSARIO.md PerfectDay/tools` vacío |
| 0.9 | Línea base | En `W/senda-base/PerfectDay`: `pnpm install`, la verificación y `PD_E2E_CLIENT_PORT=5187 PD_E2E_SERVER_PORT=2587 python3 tests/run_tests.py` (ejecuta Vitest, la batería E2E, TC-006 y TC-008). Si un E2E falla, repítelo una vez (`pnpm e2e <fichero>` con esos puertos); lo que falle a veces es «inestable», lo que falle siempre es «rojo de partida». **TC-008 debe salir en rojo y solo por HU-049 a HU-053 y HU-060 a HU-069** (las quince historias que acabas de crear, aún sin casos): mira `tests/evidence/<fecha>/TC-008/cobertura.log`. Es el único rojo esperado de la línea base y desaparece al cerrar R1 (ESP-012 §6.5.1) | Pega el resultado en §7 («Línea base»), con la lista de HU que da TC-008, y **confírmalo en git antes de la 0.10**, en un commit propio de ese único fichero: `git add PerfectDay/okf/plan/senda-v2/BRIEF-ORQUESTACION.md` y `git commit` con el mensaje «PerfectDay La Senda v2 fase 0: línea base»; después `git status --short PerfectDay` debe salir vacío (así el cierre de R1 se fusiona sobre un árbol limpio). Si TC-008 lista otra HU u otro requisito, corrige la fase 0 antes de seguir. Si hay un rojo de partida en ficheros de La Senda, **para y pregunta a Miki** |
| 0.10 | Contrato de `MatchScreen` | §1.3. Se hace después de la 0.9, para que la línea base sea la del código sin tocar | §1.3 |

### 1.1 Registrar las decisiones

Las decisiones de La Senda son ficheros escritos a mano (`decisions/DEC-054-*.md` a `DEC-064-*.md`). `tools/gen_decisiones.py` no los toca, pero **reescribe `decisions/INDEX.md` entero** leyendo su frontmatter: el índice no se edita a mano. Tal como está hoy, el script solo asigna la sección de La Senda a DEC-054..064 (`AREAS_MANUALES`, `range(54, 65)`); una decisión posterior sin área caería en «Contenido y unidades». Por eso el orden es este:

1. **Amplía `tools/gen_decisiones.py`** (cuatro cambios, ninguno más):
   - En `AREAS_MANUALES`, sustituye la línea de `"senda"` por dos: `**{f"DEC-{n:03d}": "senda" for n in (*range(54, 75), 80, 81)}` y `**{f"DEC-{n:03d}": "senda-interfaz" for n in range(75, 80)}`.
   - En el diccionario `names` de `main()`: cambia el nombre de `"senda"` a `"La Senda, modo roguelite (Ola 3 del roadmap; v1: ESP-008 y ESP-009; v2: ESP-010 y ESP-012)"` y añade `"senda-interfaz": "La Senda v2: interfaz (ESP-011)"`.
   - En la lista de áreas del bucle `for a in [...]`, añade `"senda-interfaz"` justo después de `"senda"`.
   - Al final de `INTRO`, añade: ` DEC-065..081 (sin DEC-070, rechazada) nacieron el 2026-11-20 con La Senda v2 (ESP-010, ESP-011 y ESP-012) tras la primera partida de Miki, que las aprobó ese día; DEC-065 sustituye a DEC-055; DEC-074 queda propuesta hasta cerrar la calibración de la ronda 3, en que sustituirá a DEC-064; DEC-081 fija cómo se integra v2 (rama de ronda y ronda 1 secuencial).` (ajusta la fecha de aprobación a la real).
2. **Crea un fichero por fila de ESP-012 §1.3**, salvo DEC-070, copiando el formato de `decisions/DEC-064-la-senda-calibracion-final.md` (frontmatter y cuerpo): `DEC-065-la-senda-reloj-por-tramos.md`, `DEC-066-la-senda-experiencia-por-participacion.md`, `DEC-067-la-senda-catalogo-de-rivales.md`, `DEC-068-la-senda-plantillas-y-asaltos.md`, `DEC-069-la-senda-plazas-de-despliegue.md`, `DEC-071-la-senda-luz-v2.md`, `DEC-072-la-senda-escalado-y-ascensiones.md`, `DEC-073-la-senda-economia-v2.md`, `DEC-074-la-senda-indicadores-v2.md`, `DEC-075-la-senda-lenguaje-visual.md`, `DEC-076-iconos-en-la-biblioteca-procedural.md`, `DEC-077-pantalla-de-partida-comun.md`, `DEC-078-detalle-en-popups.md`, `DEC-079-la-interfaz-no-recalcula-reglas.md`, `DEC-080-la-senda-muerte-permanente.md`, `DEC-081-la-senda-v2-r1-secuencial-y-rama-de-ronda.md`. Los títulos son los de ESP-012 §1.3, sin cambios.
3. **Campos**: `Fecha: 2026-11-20` (o la de la aprobación); `Nivel: alta` (065, 066, 068, 069, 077 y 080) o `media` (el resto), y la etiqueta `nivel-alta` o `nivel-media` en `tags` (el índice lee el nivel de ahí); `Trazabilidad` hacia ESP-010 o ESP-011 (sección), sus REQ y HU, y los ficheros de código de ESP-012 §6.4 que la materializan. En DEC-066, la «Decisión» incluye que fuera de una batalla la experiencia solo se compra (ESP-012 §4.4, regla 5); en DEC-073, que Los Cazadores llevan arquero, asesino y lancero con el druida en la reserva; en DEC-079, que el rival tipo lo da `typicalRival` y es siempre un soldado de rango 1. **DEC-081** («La Senda v2: R1 secuencial y rama de ronda»): `Nivel: media`; «Decisión» y «Razón», el texto completo de su fila de ESP-012 §1.3; `Trazabilidad` hacia ESP-012 §6.3, §6.3.1 y §6.6 y hacia §2 de esta guía, sin REQ, HU ni código; `related: [ESP-012, ESP-009]`; no sustituye a ninguna.
4. **Estado**: todas `status: vigente` y `Estado: vigente`, con una excepción. **DEC-074 nace `status: borrador`** y `Estado: propuesta (pasa a vigente al cerrar la calibración de la ronda 3)`, **sin** `supersedes`, con `related: [DEC-064]` y los objetivos de ESP-010 §8: hasta entonces la calibración vigente es DEC-064 y no hay dos a la vez. Al cerrar R3 (§2.5, paso 14): completa DEC-074 con los números finales del carril S, ponle `status: vigente`, `Estado: vigente` y `supersedes: [DEC-064]`; pon `status: sustituida` y `Estado: sustituida por DEC-074` en DEC-064; regenera el índice.
5. **DEC-055**: `status: sustituida` y `Estado: sustituida por DEC-065` (DEC-065 lleva `supersedes: [DEC-055]`). **DEC-056**: sigue `vigente`; añade `DEC-080` a su `related` y esta línea al final del campo «Decisión»: «Desde DEC-080 esta regla de caídas rige en el modo sin muerte permanente» (texto único; ESP-012 §5 remite aquí).
6. **Regenera el índice**: `python3 tools/gen_decisiones.py`.

Hecho cuando: `python3 tools/gen_decisiones.py` ejecutado **dos veces seguidas** deja `git status --short PerfectDay/decisions PerfectDay/tools` igual tras la primera y tras la segunda (solo tus ficheros nuevos y editados e `INDEX.md`); en `decisions/INDEX.md`, DEC-065 a DEC-074, DEC-080 y DEC-081 están en la sección de La Senda, DEC-075 a DEC-079 en «La Senda v2: interfaz (ESP-011)», DEC-055 dice «sustituida por DEC-065» y DEC-074 dice «propuesta»; `validate_okf.py` con 0 errores.

### 1.2 Requisitos e historias en los generadores

`okf/requisitos/` y `okf/hu/` se regeneran enteros desde `tools/gen_requisitos.py` y `tools/gen_hu.py`: el alta se hace **en los generadores**.

| Qué | Cómo |
|---|---|
| REQ-076 a REQ-082 y REQ-090 a REQ-099 | Añádelos a `gen_requisitos.py` junto a REQ-075 (línea que contiene `"REQ-040","REQ-041"`), con su texto de ESP-010 §7.1 y ESP-011 §8.1, área `unjugador`, prioridad `should`, iteración `2`, `related` `ESP-010`, `ESP-011`, `ESP-012` y las DEC de su tema, origen «No existía en el juego original» |
| REQ-075 | Sustituye su texto por el de ESP-010 §7.2 |
| Hito nuevo | En `gen_hu.py`: `HITOS["S2"] = ("La Senda v2", "R1 a R3", "ESP-012", "2")` y `HITOS_SIN_TC["S2"] = "TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5"` |
| Texto fijo del índice | `render_index` escribe hoy `"TC-440..TC-579"` para toda HU sin casos en el generador: cámbialo para que tome el rango del hito (`S`: TC-440..TC-579; `S2`: TC-580..TC-829) |
| HU-049 a HU-053 y HU-060 a HU-069 | Añádelas con la función `H(...)`, épica `unjugador`, hito `S2`, con los once campos de la plantilla tal como están en ESP-010 §7.3 y ESP-011 §8.2 |
| HU-043, HU-044 y HU-045 | Sustituye sus textos por los de ESP-010 §7.4; siguen en el hito `S` |
| HU-042 y HU-046 | Cambia «horas» y «minutos» por «tramos» en sus textos; HU-046: la senda termina al perder una batalla, y el modo de muerte permanente se ve en el fin y la crónica |

Hecho cuando: existen los ficheros nuevos en `okf/requisitos/` y `okf/hu/`; ejecutar los dos generadores dos veces no cambia nada; `python3 tools/validate_okf.py` da 0 errores. El caso TC-006 (los generadores no cambian nada) **no** lo ejecuta `pnpm test`: lo ejecuta `python3 tests/run_tests.py` (función `tc006`), junto con TC-008 (función `tc008`: cada historia con un caso feliz y otro de error). Lanzas ese script en la tarea 0.9 y al cerrar cada ronda (§2.5). Las historias nuevas nacen sin casos, así que TC-008 queda en rojo hasta el cierre de R1.

### 1.3 Contrato de `MatchScreen` (tarea 0.10)

El carril C usa en R1 y R2 tres propiedades de `MatchScreen` que implementa el carril U (en R2, en paralelo con otros). Para que el contrato esté fijado desde el primer momento, decláralas tú antes de lanzar a nadie (ESP-012 §4.5, punto 1):

- En `apps/client/src/ui/MatchScreen.tsx`, dentro de `interface Props`, después de `header`, añade las tres propiedades opcionales `frameColor?: string`, `onUnitInfo?: (unitId: string) => void` y `avisos?: Readonly<Record<string, string>>`, cada una con el comentario de ESP-012 §4.5 y una línea `// DEC-077: contrato v2; las implementa el carril U`. No las desestructures ni las uses.
- Hecho cuando: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm --filter @perfectday/client build` en verde; el commit toca un solo fichero y solo añade líneas. Commit propio: `PerfectDay La Senda v2 fase 0: contrato de MatchScreen`.

## 2. Ciclo de una ronda

Orden de lanzamiento y de fusión de cada ronda: ESP-012 §6.3. Qué debe estar en verde y qué puede estar en rojo tras cada fusión: ESP-012 §6.3.1.

Al abrir la ronda:

| # | Qué haces | Órdenes |
|---|---|---|
| 0 | Crea la rama de ronda y su worktree desde `perfectday/senda` | Desde `/Users/miki/Desarrollo/GIT`: `git worktree add -b perfectday/senda2-r<n> W/senda2-r<n> perfectday/senda`; en `W/senda2-r<n>/PerfectDay`: `pnpm install` |

Para cada «paso» de la tabla de ESP-012 §6.3 (en R1 cada paso es un solo carril):

| # | Qué haces | Órdenes |
|---|---|---|
| 1 | Crea el worktree y la rama de cada carril del paso **desde la rama de ronda**, con el siguiente sufijo libre (normalmente, vacío) | Desde `/Users/miki/Desarrollo/GIT`: `git branch --list "perfectday/senda2-<c>-r<n>*"; git worktree list \| grep "senda2-<c>-r<n>"`; después `git worktree add -b perfectday/senda2-<c>-r<n><sufijo> W/senda2-<c>-r<n><sufijo> perfectday/senda2-r<n>` |
| 2 | Lanza a los agentes del paso **en el mismo mensaje** (herramienta Agent, `model: "opus"`, plantilla de §3) y espera sus informes. En R1 lanzas uno solo y no lanzas el siguiente hasta haber fusionado este | — |
| 3 | Revisa cada informe con la lista de §4, **antes de fusionar**. Si es parcial: §2.1 | `git -C W/senda2-<c>-r<n> diff --stat perfectday/senda2-r<n>...HEAD` |
| 4 | Repite en el worktree del agente la verificación que le toca (ESP-012 §10.1): la completa; en R1, la de núcleo para N y la de núcleo y simulador para S | BRIEF-COMUN §7; ESP-012 §10.1 |
| 5 | Fusiona en la **rama de ronda**, en el orden fijo de ESP-012 §6.3 (si el que va segundo termina antes, espera). Tras **cada** fusión, `pnpm install` y lo que diga la columna «Se comprueba» de su fila en ESP-012 §6.3.1. Un rojo que no esté en «Rojo permitido» es del carril recién fusionado: relánzalo (§2.1). No ejecutes E2E aquí salvo donde la fila lo pida (en R1, tras A y tras C). En R2 y R3 el carril C no se fusiona en este paso: §2.4 | En `W/senda2-r<n>`: `git merge --no-ff perfectday/senda2-<c>-r<n><sufijo>` |
| 6 | Atiende las «Peticiones a otros carriles» (§2.2). Copia a las notas del carril siguiente lo que le deja este: de N en R1, la **tabla de migración** (va a S y a C); de N en R2 y R3, la lista de «rojos heredados» (a su dueño) | — |
| 7 | **Copia a `senda-base` lo que no está en git y solo después retira el worktree** de cada carril fusionado. `tests/evidence/` y `tests/results/` están en `.gitignore`: `git status` no los ve y `git worktree remove` los borra sin avisar. De todo carril, sus evidencias. Del carril S (en cualquier ronda y parte), además y siempre, **sus informes de balance**: son la base de DEC-074 y del informe a Miki, y no se recuperan sin repetir la calibración. Comprueba que la copia está (los `.json` y `.md` que cita el informe de S) y entonces retira el worktree, **solo si** `git status --short` está vacío; si no, mira qué hay y pregunta a Miki antes de usar `--force`. Las ramas se conservan. En R2 y R3 el worktree de C no se retira aquí, sino tras su integración (§2.4), con estas mismas órdenes | `mkdir -p W/senda-base/PerfectDay/tests/evidence W/senda-base/PerfectDay/tests/results/senda-balance`; `cp -R W/senda2-<c>-r<n><sufijo>/PerfectDay/tests/evidence/. W/senda-base/PerfectDay/tests/evidence/` (si la carpeta existe); si el carril es S: `cp -R W/senda2-s-r<n><sufijo>/PerfectDay/tests/results/senda-balance/. W/senda-base/PerfectDay/tests/results/senda-balance/` y `ls W/senda-base/PerfectDay/tests/results/senda-balance/`; después `git -C W/senda2-<c>-r<n><sufijo> status --short` y `git worktree remove W/senda2-<c>-r<n><sufijo>` |

Cuando todos los pasos de la ronda están fusionados en la rama de ronda: cierre (§2.5). **No fusiones nada en `perfectday/senda` antes del cierre.**

### 2.1 Informe parcial

| Caso | Qué hacer |
|---|---|
| Quedan tareas y lo confirmado está en verde (con la verificación que le toca al carril) | Relanza al mismo carril en el mismo worktree y la misma rama, con las tareas pendientes y el punto exacto en «Notas de esta ronda» |
| El agente se detuvo por una duda de diseño | **Para y pregunta a Miki** con la duda literal. No la resuelvas tú |
| El agente se detuvo porque necesita algo de otro carril | §2.2 |
| Es un carril de la cadena de R1 (A, U, N, S o C) | No lances el siguiente hasta que este esté completo, verificado y fusionado en la rama de ronda: cada uno trabaja sobre lo que deja el anterior. N no está terminado sin N1-01 a N1-11, la verificación de núcleo en verde y la tabla de migración; S, sin la verificación de núcleo y simulador en verde; C, sin la verificación completa y la batería E2E completa en verde |
| Es el carril N de R2 (el más grande de esa ronda) y entrega parcial | Relánzalo en su mismo worktree y rama antes de abrir S y C; no los abras sobre unas reglas a medias |
| Segundo informe parcial del mismo carril en la misma ronda sin avance | **Para y pregunta a Miki** |

### 2.2 Peticiones entre carriles

| Caso | Qué hacer |
|---|---|
| La petición **no impide** terminar a quien la hace | (Si el dueño es C en R2 o R3 y aún no está fusionado: la fila de C, más abajo.) Tras fusionar el paso en la rama de ronda, rama y worktree nuevos para el carril dueño, con el siguiente sufijo libre (§2, paso 1): `git worktree add -b perfectday/senda2-<c>-r<n><sufijo> W/senda2-<c>-r<n><sufijo> perfectday/senda2-r<n>`. Lanza al carril dueño con la petición literal en «Notas de esta ronda» y ese directorio y rama en la plantilla; revisa, fusiona en la rama de ronda y sigue. En R1, hazlo antes de lanzar al carril siguiente de la cadena |
| La petición **bloquea** | Fusiona primero en la rama de ronda a quien sí terminó. Relanza al dueño como en la fila anterior y fusiónalo. En el worktree del carril bloqueado (que sigue existiendo, porque no se ha fusionado): `git merge perfectday/senda2-r<n>`. Relánzalo ahí con sus tareas pendientes |
| En R1, la petición es a un carril anterior de la cadena y su arreglo cambia algo que ya adaptó otro (por ejemplo, C pide a N un cambio que afecta a `bots/`) | Tras fusionar al dueño, comprueba la verificación del eslabón afectado (para `bots/`, la de núcleo y simulador); si falla, relanza a ese carril (S) con el mismo procedimiento antes de volver al que pidió |
| En R2 o R3, la petición es **al carril C** y C aún no está fusionado en la rama de ronda (es decir, siempre hasta su integración, §2.4) | **No crees una rama nueva para C**: tendría dos ramas vivas a la vez, y §2.4 da por hecha una sola (`W/senda2-c-r<n>`). Añade la petición a las «Notas de esta ronda» de su parte siguiente (en R2, la parte 2) o, si ya no le queda ninguna, a las de su integración (§2.4, punto 4), siempre en su mismo worktree y rama. La regla del sufijo libre solo vale para C después de fusionarlo |
| Un test de N o de C falla porque S cambió un número | Es un defecto del test (ESP-012 §8.1): petición al dueño del test. **No** deshagas el cambio de S |
| La petición es sobre un fichero tuyo (`package.json`, configuración, `App.tsx`, `okf/`) | Hazla tú en la rama de ronda si es de código y mecánica (los documentos de `okf/` se tocan en `senda-base`, en el cierre); si cambia el alcance, pregunta a Miki |

### 2.3 Carriles que se lanzan en partes

Las partes de un carril comparten worktree y rama, salvo que entre una y otra se haya fusionado (entonces, rama nueva con el siguiente sufijo libre).

- **N en R1**: un lanzamiento con N1-01 a N1-11. Si llega parcial, §2.1. No hay tarea de puente.
- **C en R1**: es el eslabón más grande de la cadena (recibe el cliente sin compilar). Un lanzamiento con C1-01 a C1-09; si llega parcial, relánzalo en su mismo worktree con lo pendiente. No lo fusiones hasta que la batería E2E completa esté en verde.
- **C en R2**: 12 tareas. Parte 1: C2-01 a C2-06 (TC-710 a TC-727 y TC-743), en paralelo con S, con N **y U** de R2 ya fusionados en la rama de ronda. Al recibir su informe, revísalo y relánzalo con la parte 2: C2-07 a C2-12 (TC-728 a TC-742). Lo pendiente de la parte 1 se suma a las notas de la parte 2.
- **S en R3**: parte 1, S3-01 y S3-02 (calibración y ascensiones). Parte 2, tras fusionar N de R3 y en una rama nueva, porque la parte 1 ya se fusionó: **el siguiente sufijo libre** (será `perfectday/senda2-s-r3b` en `W/senda2-s-r3b` salvo que una petición ya haya ocupado la `b`; entonces, `c`). Tareas S3-04, S3-05 y S3-03, en ese orden (enseñanzas de rival, recalibración de cierre con todo activo e informe final).
- **N en R2**: un solo lanzamiento; si llega parcial, §2.1.
- **Notas para S**: en R1 no hay nadie en paralelo: «Carriles con E2E en paralelo: no». En R2 y R3, cuando S se lanza en el mismo paso que C, U o A, escribe «Carriles con E2E en paralelo: sí; usa `--hilos=2`» (ESP-012 §8.4, punto 6).

### 2.4 Integración de C (último paso de R2 y de R3)

En R1 no existe este paso: C es el último de la cadena, trabaja ya sobre todo lo demás y se fusiona como cualquier otro (§2, paso 5) cuando su verificación completa y su batería E2E están en verde. En R2 y R3, C se fusiona el último y nunca directamente (ESP-012 §6.3.1, punto 6):

| # | Qué haces | Órdenes |
|---|---|---|
| 1 | Con S, U y A de la ronda ya fusionados en la rama de ronda y sin ningún agente en marcha, trae la rama de ronda a la rama de C | `git -C W/senda2-c-r<n> merge perfectday/senda2-r<n>` |
| 2 | Verificación y batería E2E **completa** en el worktree de C, con sus puertos | En `W/senda2-c-r<n>/PerfectDay`: `pnpm install`, la verificación y `PD_E2E_CLIENT_PORT=5191 PD_E2E_SERVER_PORT=2591 pnpm e2e` |
| 3 | Si todo está en verde (salvo inestables de la línea base): fusiona C en la rama de ronda | En `W/senda2-r<n>`: `git merge --no-ff perfectday/senda2-c-r<n>`; verificación. Después, el paso 7 de §2 para el worktree de C (copia de sus evidencias a `senda-base` y retirada) |
| 4 | Si algo falla: relanza a C en ese mismo worktree con la plantilla de §3 y, en las notas, «Integración de C: adapta tus ficheros a lo que han fusionado los demás carriles» y la salida literal de cada fallo. Vuelve al punto 2 | — |
| 5 | Si el fallo está en un fichero que no es de C (por ejemplo, un E2E de otro modo): es una petición al carril dueño (§2.2) | — |
| 6 | Segundo intento de integración sin avance | **Para y pregunta a Miki** |

### 2.5 Cierre de ronda

Con todos los carriles de la ronda fusionados en la rama de ronda y **sin ningún agente en marcha** (ESP-012 §8.4, punto 6):

| # | Qué haces | Órdenes |
|---|---|---|
| 8 | Comprueba que los puertos de integración están libres: `playwright.config.ts` reutiliza un servidor que ya esté escuchando, y podría ser el de una prueba anterior con otro commit | `lsof -nP -iTCP:5187 -sTCP:LISTEN; lsof -nP -iTCP:2587 -sTCP:LISTEN`: las dos sin salida. Si hay un proceso que lanzaste tú (§6), páralo; si no es tuyo, **para y pregunta a Miki** |
| 9 | Verificación completa e informe HTML en el worktree de la **rama de ronda** | En `W/senda2-r<n>/PerfectDay`: `pnpm install`, la verificación de BRIEF-COMUN §7 y `PD_E2E_CLIENT_PORT=5187 PD_E2E_SERVER_PORT=2587 python3 tests/run_tests.py` (crea `tests/results/report.html` y ejecuta TC-006 y TC-008). **Siempre con esos puertos**: sin ellos el script usa 5173 y 2567, que son de Miki. Después `git status`: los generadores no deben haber cambiado nada |
| 10 | Comprueba los criterios de cierre de ESP-012 §10.2 sobre la rama de ronda. **TC-008 en verde es obligatorio desde R1**; si falla, su `cobertura.log` dice qué historia no tiene caso feliz o de error: es una petición al carril que la tabla de ESP-012 §6.5.1 señala | — |
| 11 | Si 9 o 10 fallan: relanza al carril dueño sobre la rama de ronda (§2.2) y vuelve al paso 8. **No fusiones en `perfectday/senda` con nada en rojo** que no sea un inestable de la línea base | — |
| 12 | **Fusión de cierre** (la única de la ronda en `perfectday/senda`) | En `W/senda-base`: `git merge --no-ff perfectday/senda2-r<n>`. Comprueba que el árbol es el verificado: `git diff --stat perfectday/senda perfectday/senda2-r<n>` vacío. `pnpm install` y la verificación (sin E2E) en `W/senda-base/PerfectDay` |
| 13 | Lleva a `senda-base` el informe y las evidencias de la rama de ronda (no van a git), **antes del paso 15** | `cp -R W/senda2-r<n>/PerfectDay/tests/results/. W/senda-base/PerfectDay/tests/results/` y `cp -R W/senda2-r<n>/PerfectDay/tests/evidence/. W/senda-base/PerfectDay/tests/evidence/` (`cp -R` añade y sobrescribe, no borra). Los informes de balance del carril S ya están en `senda-base` desde el paso 7 de §2, que los copió antes de retirar su worktree: comprueba que siguen ahí con `ls W/senda-base/PerfectDay/tests/results/senda-balance/` y que están los de todas las partes de S de la ronda. Si falta alguno, **para**: no retires ningún worktree más y pregunta a Miki |
| 14 | En `senda-base`: registra las decisiones informadas; anota las «reglas cerradas» de los carriles en ESP-012 §12; actualiza `GLOSARIO.md` si hay términos nuevos; si el contrato cambió con motivo, actualiza ESP-012 §4. En R3, además, pasa DEC-074 a vigente (§1.1, punto 4). `python3 tools/validate_okf.py` y confirma en git | `git add` con rutas concretas |
| 15 | Retira el worktree de la rama de ronda, solo con el paso 13 hecho y comprobado (`ls W/senda-base/PerfectDay/tests/results/report.html`) y si `git -C W/senda2-r<n> status --short` está vacío (la rama se conserva) | `git worktree remove W/senda2-r<n>` |
| 16 | Informa a Miki (§6) | — |
| 17 | **No te detienes: abre la ronda siguiente** (paso 0; decisión de Miki: R1, R2 y R3 se encadenan, como en v1). Solo tras R3 esperas a que Miki juegue. Si Miki manda ajustes mientras tanto, van a las «Notas de esta ronda» de la siguiente | — |

## 3. Plantilla de lanzamiento de un agente

Herramienta Agent, agente de propósito general, `model: "opus"`. Un agente por carril; en R1, uno solo en marcha cada vez. Texto (sustituye lo que va entre `<>`):

```text
Vas a implementar una parte de La Senda v2, el modo roguelite del juego PerfectDay.

Carril: <LETRA>. Ronda: R<n>.
Directorio de trabajo: /Users/miki/Desarrollo/GIT/.claude/worktrees/senda2-<letra>-r<n><sufijo>/PerfectDay
Rama activa: perfectday/senda2-<letra>-r<n><sufijo> (no la cambies).

Lee, en este orden y completos:
1. okf/plan/senda-v2/BRIEF-COMUN.md
2. okf/plan/senda-v2/<encargo>

Haz únicamente las tareas de la ronda indicada (y de la parte indicada, si la hay). Esos dos
documentos y los que citan (ESP-012, ESP-010 y ESP-011) son tu especificación completa; no
tienes más contexto que ese. Consulta decisions/INDEX.md antes de tomar decisiones y no
registres decisiones nuevas: infórmalas. No reabras las reglas cerradas. Empieza ejecutando
la verificación y anota el estado de partida. Termina con el informe final con el formato de
BRIEF-COMUN §8; si no puedes terminar, entrégalo como parcial.

Restricciones: no toques nada fuera de PerfectDay/; no hagas git push; commits locales con
git add de rutas concretas y la línea final
«Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>»; no leas .env; no uses los puertos
5173 ni 2567; no borres ramas ni worktrees; no fusiones ramas.

Notas de esta ronda:
- Tests inestables de la línea base: <lista de §7, o «ninguno»>
- Estado de la rama que recibes (ESP-012 §6.3.1): <lo que la fila anterior de la tabla de tu ronda deja en
  «Rojo permitido», o «todo en verde». En R1, para S y C: «tu código no compila contra el contrato v2:
  adaptarlo es tu primera tarea» y la tabla de migración del informe de N, entera. En R2 y R3: la lista de
  rojos heredados que te toca quitar, o «ninguno»>
- Verificación que debes dejar en verde: <completa / de núcleo (N en R1) / de núcleo y simulador (S en R1)>
- Carriles con E2E en paralelo (solo para S): <sí: usa --hilos=2 / no>
- Respuestas de Miki distintas de la opción por defecto que afectan a tu carril: <P-xx: … o «ninguna»>
- Peticiones de otros carriles, ajustes de Miki tras jugar, tareas pendientes de un informe
  parcial, parte que te toca: <… o «ninguna»>
```

| Carril | `<LETRA>` | `<letra>` | `<encargo>` | Puertos E2E |
|---|---|---|---|---|
| Núcleo y datos | N | n | `BRIEF-N-nucleo.md` | — |
| Arte y cimientos visuales | A | a | `BRIEF-A-arte.md` | 5193 y 2593 |
| Pantalla de partida común | U | u | `BRIEF-U-combate.md` | 5192 y 2592 |
| Cliente de La Senda | C | c | `BRIEF-C-cliente.md` | 5191 y 2591 |
| Simulador y calibración | S | s | `BRIEF-S-simulador.md` | — |

`<sufijo>` es el siguiente libre: vacío en el primer lanzamiento de un carril en la ronda y `b`, `c`… en una rama nueva posterior (§2, paso 1; §2.2 y §2.3). El worktree se crea siempre desde la rama de ronda.

Si Miki eligió una alternativa de ESP-012 §3, copia en las notas la frase de su columna «Si Miki elige otra cosa» para el carril afectado.

## 4. Qué comprobar en cada informe

| Comprobación | Cómo |
|---|---|
| Solo tocó sus ficheros | Antes de fusionar: `git diff --stat perfectday/senda2-r<n>...perfectday/senda2-<c>-r<n>` frente a ESP-012 §6.4. **Sin excepciones**: N no toca `bots/`, `apps/` ni `tests/e2e/` (no hay puente). La única creación cruzada admitida es `ui/combate/combate.css` vacío, del carril A en A1-01 |
| N entregó la tabla de migración (R1) | Está en su anexo y cubre cada nombre que devuelve `git diff perfectday/senda2-r1...perfectday/senda2-n-r1 -- PerfectDay/packages/senda/src/index.ts PerfectDay/packages/senda/src/types.ts PerfectDay/packages/content/src/senda.ts \| grep -E '^-.*export'`. Como esa orden solo ve exportaciones, pasa además las tres comprobaciones de §4.1 (campos de tipos, `kind` y `type` de efectos y eventos, y claves de `senda.json`). Cópiala entera en las notas de S y de C |
| S y C dejaron su código en verde sin desactivar tests (R1) | En su rama: la verificación que les toca (ESP-012 §10.1) y `git diff perfectday/senda2-r1...perfectday/senda2-<c>-r1 \| grep -E '^\+.*([.]skip\|[.]fixme)'` vacío |
| Rojos heredados (R2 y R3) | N los lista (fichero, TC y motivo) y no ha tocado esos tests; tras fusionar al dueño, ninguno sigue en rojo |
| Los casos trazan a su historia | Cada caso que la tabla de ESP-012 §6.5.1 asigna al carril en esta ronda cita esa HU en su `traces_to` y lleva `happy-path` o `error-path` según la columna: `grep -l "HU-0NN" tests/cases/TC-*.md` |
| El carril U no cambió lo que comprueban los E2E ajenos | Lee entero `git diff perfectday/senda2-r<n>...perfectday/senda2-u-r<n> -- PerfectDay/tests/e2e` (no el `--stat`). Solo valen cambios en cómo se localiza o se pulsa un elemento. `git diff perfectday/senda2-r<n>...perfectday/senda2-u-r<n> -- PerfectDay/tests/e2e \| grep -E '^[-+].*(expect\(\|test\(\|[.]skip\|[.]fixme)'` debe salir vacío; cada línea que salga se justifica una a una o se rechaza. Ningún fichero `*-senda-*.spec.ts` tocado |
| No tocó `rules-core`, `protocol`, `ai`, `server`, `package.json`, el lockfile, `okf/` (salvo `tests/cases` de su rango), `decisions/` ni `GLOSARIO.md` | El mismo `git diff --stat` |
| El carril S solo cambió números en `senda.json` | `git diff perfectday/senda2-r<n>...perfectday/senda2-s-r<n> -- PerfectDay/packages/content/data/senda.json`: ninguna clave, id ni elemento añadido o quitado (en R3 puede cambiar el contenido de `rivales.ensenables`, que es su tarea S3-04) |
| La verificación es real | Repite en el worktree del agente la que le toca (ESP-012 §10.1) |
| Tests anotados como inestables | Compáralos con la línea base de §7; los que no estén, repítelos una vez (con el simulador parado, si S estaba en marcha): si fallan, son fallos reales. Para el carril U, ESP-012 §8.4, punto 3. Los rojos permitidos de ESP-012 §6.3.1 no cuentan |
| Los casos de test tienen definición, traza y evidencia | `python3 tools/validate_okf.py`; `ls tests/cases/` y `ls tests/evidence/<fecha UTC>/` frente al rango del carril (ESP-012 §6.5) |
| Ningún test fija un número de balance | Lee los tests nuevos de N y de C: los números salen de `ctx.config`, de `sendaCtx().config` o de `withConfig` |
| El contrato sigue siendo el de ESP-012 §4 | Compara `packages/senda/src/types.ts`, `index.ts` y `packages/content/src/senda.ts` con el plan, y `Props` de `MatchScreen`, `spriteFor` y `artFor` (que no debe haber cambiado) con ESP-012 §4.5; si cambió con motivo, actualiza ESP-012 §4 |
| No hay alcance extra | Compara los commits con las tablas de ESP-012 §7 |
| Vocabulario | `grep -rniE "gal[oó]n\|campanada\|minutos\|retirada\|mercenario"` no devuelve nada (salvo comentarios que citen v1) sobre los ficheros **del carril que revisas**: N, `--exclude-dir=bots packages/senda/src packages/content/src/senda.ts packages/content/data/senda.json`; S, `packages/senda/src/bots apps/sim/src`; C, `apps/client/src`. Sobre todas esas rutas a la vez, en el cierre de R1. «Hora» no entra en ese patrón porque «ahora» es texto legítimo de la línea de tiempo; en los datos se comprueba aparte: `grep -nE '\bhoras?\b\|[a-z]Horas?\|[Mm]inuto' packages/content/data/senda.json` vacío desde la fusión de N en R1 |
| Sin horas ni minutos en pantalla | En las capturas de las evidencias de C no aparece ninguna hora (`\d\d:\d\d`) |
| Atribución | `git log perfectday/senda2-r<n>..perfectday/senda2-<c>-r<n> --format=%b \| grep -c "Co-Authored-By: Claude Opus 5.5"` igual al número de commits |
| Informe de balance (carril S) | La tabla final está en «Anexos del carril», en los dos modos, con la ruta de cada fichero; los ficheros existen en su worktree (`ls W/senda2-s-r<n><sufijo>/PerfectDay/tests/results/senda-balance/`) **antes** de retirarlo (§2, paso 7) |
| El carril A no cambió el contrato de `artFor` (R1) | `git diff --stat perfectday/senda2-r1...perfectday/senda2-a-r1` no lista `apps/client/test/f4-editor.test.ts`, `apps/client/src/ui/editor` ni `apps/client/src/editor`; en su worktree, `pnpm exec vitest run apps/client/test/f4-editor.test.ts` en verde |

### 4.1 Comprobaciones de la tabla de migración (R1, informe de N)

La orden de la tabla de arriba solo ve líneas `export`. La mayor parte de la migración son campos de interfaz, tipos de efecto y claves de datos, así que pasa también estas tres, desde `/Users/miki/Desarrollo/GIT`. Cada línea que salga debe estar en la tabla de migración de N (con su sustituto) o ser un id de datos que desaparece con motivo (una plantilla, una reliquia); si falta, devuelve el informe a N como parcial.

```bash
R=perfectday/senda2-r1; N=perfectday/senda2-n-r1
# 1. Campos de tipos eliminados o renombrados (galones, minutos, recargoPlazo, units, despliegueMax…)
git diff $R...$N -- PerfectDay/packages/senda/src/types.ts PerfectDay/packages/content/src/senda.ts \
  | grep -E '^-[[:space:]]+(readonly[[:space:]]+)?[A-Za-z]+\??:'
# 2. Tipos de efecto, de evento y de acción eliminados ("galones", "sinGalones", "minutosPorUT", "galonesGanados"…)
git diff $R...$N -- PerfectDay/packages/senda/src/types.ts PerfectDay/packages/content/src/senda.ts \
  | grep -E '^-.*(kind|type): *(z\.literal\()?"'
# 3. Claves de senda.json que desaparecen (rutas de clave; los elementos de una lista se funden en «[]»)
claves() { git show "$1:PerfectDay/packages/content/data/senda.json" | python3 -c '
import json, sys
def rutas(o, p=""):
    if isinstance(o, dict):
        for k, v in o.items(): yield from rutas(v, p + "." + k)
    elif isinstance(o, list):
        for v in o: yield from rutas(v, p + "[]")
    else: yield p
print("\n".join(sorted(set(rutas(json.load(sys.stdin))))))'; }
diff <(claves $R) <(claves $N) | grep '^<'
```

## 5. Puertas de calidad y preguntas a Miki por ronda

| Ronda | Puerta para cerrarla | Preguntas para Miki (las de R1 y R2 van en el informe de la ronda, sin esperar respuesta; se repasan todas en su prueba final) |
|---|---|---|
| R1 | Criterios de ESP-012 §10.2; el `grep` de vocabulario de §4 limpio sobre todas las rutas; TC-008 en verde; una sola fusión en `perfectday/senda`; los E2E de los demás modos en verde con la pantalla de combate nueva | ¿Se entiende el reloj por tramos de un vistazo? ¿Se nota que las UT gastan tramos? ¿La muerte permanente da el peso que buscas o frustra? ¿Los ascensos llegan al ritmo que esperabas? ¿La línea de tiempo y el alcance se leen bien? ¿Algo de la pantalla de combate nueva molesta en los otros modos? |
| R2 | Lo anterior; el informe del simulador con los 34 indicadores en los dos modos; si la prueba de concepto del catálogo de rivales (N2-01) falla, **para y pregunta a Miki** antes de lanzar S y C | ¿Los combates son desafiantes sin ser una moneda al aire? ¿Se ve venir lo que trae el rival? ¿Los asaltos y el relevo se entienden? ¿«Potenciar o añadir» es una decisión real? ¿«Sentencia» se acepta? ¿Cuánto duró tu senda? |
| R3 | ESP-012 §10.3; DEC-074 pasada a vigente y DEC-064 a sustituida (§1.1, punto 4) | ¿Las enseñanzas de rival merecen la pena? ¿Aceptas las desviaciones de indicadores que queden? ¿Fusionamos `perfectday/senda` en la rama principal? |

Cuándo parar y preguntar a Miki, además de lo anterior:

- Antes de empezar (tarea 0.1) y al final de R3. **Entre rondas no paras.**
- Solo te detienes a mitad de camino por una de estas tres causas: un bloqueo (los casos de esta lista), un fallo de verificación que no puedas resolver relanzando al carril dueño, o una calibración que no converge.
- Cuando un agente se detiene por una duda de diseño o propone cambiar una regla cerrada.
- Cuando la calibración no converge (ESP-012 §9): con la tabla de datos que entrega el carril S.
- Cuando algo exige tocar `rules-core`, `protocol`, `ai` o `server`.
- Cuando en el cierre de una ronda la rama de ronda no llega a verde tras relanzar una vez al carril dueño: no fusionas en `perfectday/senda`.
- Antes de cualquier operación destructiva o irreversible: `--force`, borrar ramas, `git push`, fusionar en `perfectday/okf-iteracion0`.
- Cuando un rojo no está en la línea base y sigue ahí tras relanzar una vez al carril dueño (o no es de ningún carril de la ronda).

## 6. Informe a Miki al cerrar cada ronda

En español, técnico y breve:

1. Qué se puede jugar y cómo arrancarlo. La Senda es local y basta el cliente: `cd W/senda-base/PerfectDay && PD_SERVER_URL=http://localhost:2587 pnpm --filter @perfectday/client exec vite --port 5187 --strictPort` → `http://localhost:5187/?modo=senda`. Para probar la pantalla de combate nueva en el modo en línea (DEC-077) hace falta además el servidor, en otra terminal y con los mismos valores de prueba que usan los E2E (`tests/e2e/playwright.config.ts`): `cd W/senda-base/PerfectDay && PD_AUTH_FAKE=1 PORT=2587 PD_PUBLIC_URL=http://localhost:5187 PD_DB_FILE=../../tests/results/prueba-v2.sqlite PD_SESSION_SECRET=e2e-secreto-solo-para-tests-0123456789 pnpm --filter @perfectday/server start`. Nunca los puertos 5173 ni 2567. Si arrancas tú esos procesos para comprobar algo, páralos al terminar: el cierre de la ronda siguiente exige 5187 y 2587 libres (§2.5, paso 8).
2. **Casos de test con evidencia**: cuántos por carril, sus rangos y sus rutas (`tests/cases/`, `tests/evidence/<fecha>/<TC>/`, `tests/results/report.html`). Un caso sin evidencia no cuenta.
3. Indicadores de balance (la tabla del carril S, en los dos modos) y cuáles no cumplen.
4. Decisiones registradas y reglas cerradas nuevas.
5. Dudas abiertas y las preguntas de §5.
6. Actualiza `~/.claude/focus/FOCO.md` con el estado de La Senda v2.

## 7. Bitácora de la sesión orquestadora

Rellénala y confírmala en git en dos momentos: tras la tarea 0.9 (la línea base, en un commit propio y antes de la 0.10) y al cerrar cada ronda (§2.5, paso 14).

| Apartado | Contenido |
|---|---|
| Respuestas de Miki a ESP-012 §3 | 2026-11-20: Miki aprobó ESP-010, ESP-011, ESP-012, DEC-065..081 (sin DEC-070) y la maqueta, y ordenó las tres rondas encadenadas. P-01 sí; P-02, P-11, P-17 y P-18 con la opción por defecto. Ninguna respuesta distinta de la opción por defecto. 2026-11-21, tras R1: seguir con R2 con objetivos rebajados en muerte permanente (DEC-082); preguntas no bloqueantes de R1 con su opción por defecto (Leva forzosa con `round`; tablero más pequeño a 720 px de alto; icono genérico existente por grupo; `utPorTramo` se revisa en el paso 6 de R3); el vite ajeno de 5187 lo paró el coordinador |
| Línea base (tarea 0.9) | 2026-11-20, commit fbb3273. Verificación de §10.1 en verde (Vitest: 84 ficheros, 595 tests; validate_okf 0 errores). `run_tests.py` con 5187 y 2587: 324/326 PASS; TC-022 no ejecutado (Docker parado, ajeno); único FAIL TC-008, solo por HU-049..053 y HU-060..069 (cobertura.log). Batería E2E completa en verde, sin inestables en esta pasada (inestables conocidos de v1: TC-436, TC-158, TC-162, TC-149). Nota: el cliente de 5187 lo servía un vite ya arrancado desde `senda-base` (mismo árbol), reutilizado por Playwright |
| R1 | 2026-11-20/21. Cadena A → U → N → S → C sin relanzamientos ni peticiones bloqueantes; ramas `perfectday/senda2-{a,u,n,s,c}-r1` fusionadas en `perfectday/senda2-r1` y esta en `perfectday/senda` (c99de42). Cierre: verificación en verde (Vitest 719), `run_tests.py` 405/406 PASS, 0 FAIL, TC-022 no ejecutado (Docker), TC-008 en verde. Por el vite ajeno ya escuchando en 5187 (servía `senda-base`), la batería del cierre y las comprobaciones tras fusión se lanzaron con los puertos libres de carril (5193/2593, 5192/2592, 5191/2591), sin agentes en marcha. 80 casos nuevos con evidencia: N 25 (TC-580..604), A 8 (TC-610..617), C 20 (TC-620..639), S 9 (TC-645..653), U 18 (TC-657..674). Calibración S1-04: el paso 1 no converge en muerte permanente (ind. 22, 23, 24, 30; causa: letalidad de los rivales v1); único ajuste `experiencia.umbrales.5` 260 → 220; escalado a Miki. Worktrees conservados (no retirados sin confirmación de Miki) |
| R2 | 2026-11-21. U y N en paralelo (fusión U → N), después S y C (dos partes), integración de C a la primera. Sin relanzamientos. Fusión de cierre `517c113` en `perfectday/senda`. Cierre: verificación en verde (Vitest 807), batería E2E 210/210 en la integración de C, `run_tests.py` 484/487 con TC-149 (inestable conocido, verde al repetir) y su agregado TC-023 como únicos FAIL; TC-022 sin Docker; TC-008 en verde. 81 casos nuevos con evidencia: N 34 (TC-675..708), C 34 (TC-710..743), S 10 (TC-750..759), U 3 (TC-765..767). Calibración S2-05 (164 ajustes numéricos): no converge ni con los objetivos de DEC-082 (fuera: 2, 4, 6, 8, 9, 10, 12, 13, 14, 17, 18, 21, 24, 26, 28, 30, 31, 32, 34); escalado a Miki con tabla, curva y tres semillas (`tests/results/senda-balance/2026-11-21-v2-r2-*`). Peticiones de C a N para N3-01: exportar `rivalDeployment` y exponer el precio de un recluta tipo. Worktrees conservados |
| R3 | 2026-11-21. Orden cambiado por DEC-083: N (con N3-01b) y U; después C, A y S (partes 1 y 2 seguidas); fusión U, N, A, S, petición de S a N (`perfectday/senda2-n-r3b`: TC-440, 545, 707 y 776 sin números de balance) e integración de C a la primera. Rama de ronda `perfectday/senda2-r3` en verde (a57b51f): Vitest 853, E2E 222/222 en la integración de C, `run_tests.py` 518/519 sin FAIL (TC-022 sin Docker), TC-008 en verde. 32 casos nuevos con evidencia: N 9 (TC-770..778), C 10 (TC-780..789), S 8 (TC-800..807), U 3 (TC-812..814), A 2 (TC-818..819). Calibración: no converge en todos los indicadores (muerte permanente: cumplen 1–4, 6, 7, 14–16, 20–23, 25, 29, 30 y 35). Miki aceptó las desviaciones (2026-11-21) y pidió `participaApoyo` a `true` (versión estricta: apoyos defensivos; incluir los ofensivos exigiría código, queda anotado). DEC-074 vigente y DEC-064 sustituida. Fusión de cierre `58451b5`; en `senda-base`: verificación en verde (853), `run_tests.py` 518/519 sin FAIL. Guía «Probarlo tú (La Senda v2)» seguida por la orquestadora hasta el primer combate con la semilla 20261119 (capturas en `tests/evidence/2026-11-21/GUIA-v2/`): muerte permanente activada por defecto, reloj por tramos sin horas, primera parada con despliegue fuera de zona; semillas sin cambios |
