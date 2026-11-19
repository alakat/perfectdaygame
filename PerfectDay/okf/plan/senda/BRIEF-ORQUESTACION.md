---
id: BRIEF-ORQUESTACION
type: doc
title: "La Senda: guía de orquestación para la sesión principal"
status: borrador
tags: [doc, plan, roguelite, agentes, orquestacion]
relations:
  refines: [ESP-009]
  related: [ESP-008, BRIEF-COMUN, BRIEF-N, BRIEF-C, BRIEF-S, DEC-055, DEC-059, DEC-060, DEC-061]
---

# BRIEF-ORQUESTACION — Guía para la sesión principal

Quién lanza a los agentes, en qué orden y qué comprueba antes de dar una ronda por cerrada.

Convenciones de esta guía:

- El repositorio git tiene su raíz en `/Users/miki/Desarrollo/GIT`; el proyecto es su carpeta `PerfectDay/`. Las órdenes `git` se ejecutan desde la raíz y las de `pnpm` y `python3`, desde `PerfectDay/` del worktree indicado.
- `W` es `/Users/miki/Desarrollo/GIT/.claude/worktrees`.
- Carril y ronda van **siempre en minúsculas** en rutas y ramas: worktrees `senda-n`, `senda-c`, `senda-s`; ramas `perfectday/senda-n-r1`, `perfectday/senda-c-r2`… En el texto que lee el agente, el carril se nombra con su letra mayúscula (N, C, S).
- Verificación: la de BRIEF-COMUN §7. Verificación completa: esa más la batería E2E.

## 1. Fase 0 — Antes de la ronda 1

La hace la sesión principal. Corresponde a ESP-009 §5.1. **No se lanza ningún agente hasta que las cuatro tareas estén hechas.**

| # | Tarea | Órdenes | Hecho cuando |
|---|---|---|---|
| 0.1 | Aprobación | Miki aprueba ESP-008 y ESP-009. DEC-054 a DEC-061 pasan a `status: vigente` (frontmatter y campo `Estado`), y se actualiza `decisions/INDEX.md` | `grep -L "status: vigente" PerfectDay/decisions/DEC-05[4-9]-*.md PerfectDay/decisions/DEC-06[01]-*.md` no devuelve nada |
| 0.2 | Confirmar los documentos en `perfectday/okf-iteracion0` | `git add` con rutas concretas: `PerfectDay/okf/plan/ESP-008-la-senda-diseno.md`, `PerfectDay/okf/plan/ESP-009-la-senda-plan-de-implementacion.md`, `PerfectDay/okf/plan/senda`, `PerfectDay/okf/plan/INDEX.md`, `PerfectDay/okf/INDEX.md`, `PerfectDay/decisions/DEC-05[4-9]-*.md`, `PerfectDay/decisions/DEC-06[01]-*.md`, `PerfectDay/decisions/INDEX.md`, `PerfectDay/GLOSARIO.md`; después `git commit` | `git ls-files PerfectDay/okf/plan/senda` lista 6 ficheros; `git ls-files PerfectDay/okf/plan` incluye ESP-008 y ESP-009; `git ls-files PerfectDay/decisions` incluye DEC-054 a DEC-061 (DEC-055 con su nombre nuevo, `DEC-055-la-senda-reloj-de-varios-dias.md`, y sin el antiguo); `git status --short PerfectDay/okf PerfectDay/decisions PerfectDay/GLOSARIO.md` sale vacío |
| 0.3 | Alta de REQ-075 y HU-041 a HU-048, y adaptación de `tools/gen_decisiones.py` | Ver §1.1 y §1.2 | Ver §1.1 y §1.2 |
| 0.4 | Rama y worktree de integración | `git branch perfectday/senda perfectday/okf-iteracion0` · `git worktree add W/senda-base perfectday/senda` · en `W/senda-base/PerfectDay`: `pnpm install` y la verificación | Verificación en verde; su resultado queda anotado como estado de partida de R1 |

La versión HTML de ESP-008 (`PerfectDay/okf/plan/ESP-008-la-senda-diseno.html`) se confirma también, igual que la de ESP-007.

### 1.1 Alta de REQ-075 y HU-041..048 con los generadores

`okf/requisitos/` y `okf/hu/` se regeneran enteros desde `tools/gen_requisitos.py` y `tools/gen_hu.py` (borran y reescriben; el caso TC-006 comprueba que regenerar no cambia nada). Un fichero escrito a mano desaparecería en la siguiente regeneración: el alta hay que hacerla **en los generadores**, y hoy no la admiten tal cual.

| Limitación actual | Qué hacer |
|---|---|
| `gen_requisitos.py` pide por cada requisito área, prioridad, iteración, `related` y «origen», que ESP-008 §13 no da | Añadir REQ-075 con: slug `la-senda`, área `unjugador`, prioridad `should`, iteración `2`, dependencias `REQ-040` y `REQ-041`, `related` `ESP-008`, `ESP-009`, `DEC-054`, `DEC-055`, `DEC-059`, `DEC-060` y `DEC-061`, origen «No existía en el juego original». Prioridad e iteración son una propuesta: confírmalas con Miki |
| `gen_hu.py`: `HITOS` solo tiene H1 a H5, con el texto fijo «fase … de ESP-003» | Añadir un hito `S` («La Senda») cuya especificación sea ESP-009 y cuya «fase» sean las rondas R1 a R3; que el texto del hito tome la especificación del propio hito (ESP-003 para H1 a H5) |
| `render_hu` pone a toda HU el tag `iteracion-1`, y `check()` exige que cada REQ trazado tenga ese tag | La iteración de una HU sale de su hito (H1 a H5: 1; S: la de REQ-075). `check()` compara cada HU con la iteración de su hito |
| `check()` exige a cada HU un caso feliz y uno de error **definidos en el generador**, y `assign_tcs()` los numera desde TC-100 (rango 100..299) | Las HU del hito `S` se declaran sin casos en el generador: sus casos son TC-440 a TC-579, escritos a mano por los carriles. `check()` no les exige casos y su línea «Casos de test» remite a ESP-009 §7. Así la numeración TC-100..182 no se mueve. `main()` solo borra `TC-1NN` y `TC-2NN`, de modo que los casos de La Senda no corren peligro |
| Texto de las HU | El de ESP-008 §13 para las ocho (HU-041 a HU-048; HU-045 «Administrar el reloj de la senda», HU-047 «Jugar con la luz» y HU-048 «Afrontar penalizaciones» incluidas), con épica `unjugador` y sus dependencias `Mandatory` y `Weak` |

Hecho cuando:

1. `python3 tools/gen_requisitos.py && python3 tools/gen_hu.py` termina sin error.
2. `git status --short PerfectDay/okf/requisitos PerfectDay/okf/hu PerfectDay/tests/cases` solo muestra los 9 ficheros nuevos (REQ-075 y HU-041 a HU-048) y los dos `INDEX.md`; ningún REQ, HU o TC anterior cambia.
3. `python3 tools/validate_okf.py` da 0 errores.
4. Una segunda ejecución de los generadores no cambia nada (`git status` igual).
5. Todo queda confirmado en `perfectday/okf-iteracion0` antes de crear `perfectday/senda` (tarea 0.4).

**Es precondición de R1**: `validate_okf.py` rechaza un caso de test que trace a una HU inexistente, y los tres carriles crean casos.

### 1.2 Adaptar `tools/gen_decisiones.py`

`tools/gen_decisiones.py` genera DEC-001 a DEC-035 y **reescribe entero `decisions/INDEX.md`**: su introducción es un texto fijo (`INTRO`) que termina en DEC-040, y solo conoce ocho áreas. A las decisiones escritas a mano (DEC-036 en adelante) las coloca en el área de `AREAS_MANUALES` o, si no figuran, en la primera etiqueta que sea un área, y si no en «Contenido y unidades». El índice actual, en cambio, está editado a mano: su introducción llega hasta DEC-061 y tiene secciones propias («Ola 1», «Ola 2», «La Senda»). Ejecutar hoy el generador las borra y recoloca DEC-041 a DEC-061, y TC-006 (que ejecuta los tres generadores) falla y deja el índice cambiado.

| Qué hacer | Hecho cuando |
|---|---|
| Añadir al generador las áreas que faltan con los títulos exactos de las secciones del índice actual, asignar a ellas DEC-041 a DEC-061 en `AREAS_MANUALES`, y llevar a `INTRO` el párrafo actual del índice | `python3 tools/gen_decisiones.py` no cambia ningún fichero (`git status --short PerfectDay/decisions` vacío) |
| Conservar los textos de estado que el índice escribe a mano («sustituida por DEC-053», «propuesta (reescrita el 2026-11-19)») y el orden actual de las entradas | La misma comprobación |
| Confirmar en `perfectday/okf-iteracion0` junto con el alta de las HU | Antes de la tarea 0.4 |

Si esta adaptación no está hecha al cerrar una ronda, el paso 11 del ciclo (§2) deja `decisions/INDEX.md` cambiado: se restaura con `git checkout -- PerfectDay/decisions/INDEX.md` y TC-006 se anota como FAIL esperado en el informe a Miki.

## 2. Ciclo de una ronda

`<r>` es el número de ronda (1, 2 o 3).

| Paso | Qué hace la sesión principal | Órdenes |
|---|---|---|
| 1 | Crea el worktree y la rama del carril N | `git worktree add -b perfectday/senda-n-r<r> W/senda-n perfectday/senda` |
| 2 | Lanza al agente N (plantilla de §3) y espera su informe | — |
| 3 | Revisa el informe (§4). Si es parcial, decide: relanzar al mismo carril con las tareas pendientes como «Notas de esta ronda», o trasladar la duda a Miki | `git diff --stat perfectday/senda...perfectday/senda-n-r<r>` |
| 4 | Fusiona N en la rama de integración y verifica | En `W/senda-base`: `git merge --no-ff perfectday/senda-n-r<r>`; después `pnpm install` y la verificación |
| 5 | Elimina el worktree de N (la rama se conserva). Si falla por ficheros sin rastrear, revisa `git status` en ese worktree y usa `--force` solo tras comprobar que no hay nada que conservar | `git worktree remove W/senda-n` |
| 6 | Crea worktrees y ramas de C y S y lanza a los dos agentes **en el mismo mensaje**, para que trabajen en paralelo | `git worktree add -b perfectday/senda-c-r<r> W/senda-c perfectday/senda` · `git worktree add -b perfectday/senda-s-r<r> W/senda-s perfectday/senda` |
| 7 | Revisa ambos informes (§4) | `git diff --stat perfectday/senda...perfectday/senda-c-r<r>` y lo mismo con `senda-s` |
| 8 | Fusiona **S y después C** en `perfectday/senda`. El único fichero que pueden tocar los dos es `tests/cases/` (rangos distintos): no debe haber conflictos; si los hay, alguien tocó un fichero ajeno | En `W/senda-base`: `git merge --no-ff perfectday/senda-s-r<r>`, verificación, `git merge --no-ff perfectday/senda-c-r<r>` |
| 9 | Atiende las «Peticiones a otros carriles» (§2.1) | — |
| 10 | Verificación en `senda-base`, sin E2E (los ejecuta el paso 11) | La verificación de BRIEF-COMUN §7 |
| 11 | Genera el informe HTML de tests | `PD_E2E_CLIENT_PORT=5187 PD_E2E_SERVER_PORT=2587 python3 tests/run_tests.py` en `W/senda-base/PerfectDay` (crea `tests/results/report.html`). **Siempre con esos puertos**: sin ellos el script lanza los E2E en 5173 y 2567, los de Miki. El script ejecuta la batería E2E completa: es la única vez que se lanza en la integración. También ejecuta TC-022 (construye y levanta el contenedor si Docker está en marcha; con Docker parado queda como no ejecutado) y TC-006 (regenera requisitos, decisiones y HU: después `git status` no debe mostrar cambios; si `gen_decisiones.py` aún no está adaptado según §1.2, después `git checkout -- PerfectDay/decisions/INDEX.md`, y TC-006 es un FAIL esperado). Las evidencias se fechan en UTC y este script usa la fecha local: no lo ejecutes entre las 00:00 y las 02:00 |
| 12 | Registra las decisiones que los agentes hayan informado; actualiza `decisions/INDEX.md`, `GLOSARIO.md` y la columna «Estado» de la tabla de rondas de ESP-009 §1; si el contrato cambió con motivo, actualiza ESP-009 §3. Confirma | — |
| 13 | Elimina los worktrees de C y S y las ramas de carril ya fusionadas | `git worktree remove W/senda-c` · `git worktree remove W/senda-s` · `git branch -d perfectday/senda-n-r<r> perfectday/senda-c-r<r> perfectday/senda-s-r<r>` |
| 14 | Informa a Miki: qué se puede jugar y cómo arrancarlo desde `W/senda-base/PerfectDay`, número de casos de test con evidencia y sus rutas, indicadores de balance (la tabla del informe de S) y dudas abiertas | — |
| 15 | **Espera a que Miki lo juegue.** No se abre la ronda siguiente sin su visto bueno. Sus ajustes van a las «Notas de esta ronda» de la siguiente | — |

Antes de eliminar un worktree, copia a `W/senda-base/PerfectDay/tests/results/senda-balance/` el informe de balance del carril S si quieres conservar el detalle: `tests/results/` y `tests/evidence/` no van a git y desaparecen con el worktree. Las evidencias se regeneran en `senda-base` con el paso 11.

### 2.1 Cómo relanzar al carril N tras peticiones de C o S

| Caso | Qué hacer |
|---|---|
| La petición **no impide** terminar a C ni a S (un test de N que fija un número, un dato cómodo en `Pendiente`) | Después del paso 8: `git worktree add -b perfectday/senda-n-r<r>b W/senda-n perfectday/senda`; lanzar a N con la plantilla de §3 y la petición literal en «Notas de esta ronda» (N aplica su §6); revisar, fusionar en `perfectday/senda`, eliminar el worktree y seguir en el paso 10 |
| La petición **bloquea** a C o a S (no pueden terminar sin ella) | Fusionar primero el carril que sí terminó. Relanzar a N como en la fila anterior y fusionarlo. En el worktree del carril bloqueado: `git merge perfectday/senda`. Relanzar a ese carril con sus tareas pendientes en «Notas de esta ronda» |
| Una segunda petición en la misma ronda | Igual, con sufijo `c` en la rama |

### 2.2 El carril C de R2 se lanza en dos partes

El encargo del carril C en R2 tiene 16 tareas. En el paso 6 se lanza a C con «Notas de esta ronda: parte 1, tareas 1 a 8 (TC-506 a TC-517)», en paralelo con S. Al recibir su informe se revisa (§4) y se le relanza en el mismo worktree y la misma rama con «parte 2, tareas 9 a 16 (TC-518 a TC-528)». Solo entonces se sigue en el paso 7. Si la parte 1 llega parcial, lo pendiente se suma a las notas de la parte 2.

## 3. Plantilla de lanzamiento de un agente

Usar el agente de propósito general con el modelo Opus 5.5 y este texto. Valores de cada carril:

| Carril | `<LETRA>` | `<letra>` | `<encargo>` |
|---|---|---|---|
| Núcleo y datos | N | n | `BRIEF-N-nucleo.md` |
| Cliente | C | c | `BRIEF-C-cliente.md` |
| Simulador y balance | S | s | `BRIEF-S-simulador.md` |

```text
Vas a implementar una parte de La Senda, el modo roguelite del juego PerfectDay.

Carril: <LETRA>. Ronda: R<r>.
Directorio de trabajo: /Users/miki/Desarrollo/GIT/.claude/worktrees/senda-<letra>/PerfectDay
Rama activa: perfectday/senda-<letra>-r<r> (no la cambies).

Lee, en este orden y completos:
1. okf/plan/senda/BRIEF-COMUN.md
2. okf/plan/senda/<encargo>

Haz únicamente las tareas de la ronda indicada. Esos dos documentos y los que citan
(ESP-008 y ESP-009) son tu especificación completa; no tienes más contexto que ese.
Consulta decisions/INDEX.md antes de tomar decisiones y no registres decisiones nuevas:
infórmalas. Empieza ejecutando la verificación y anota el estado de partida. Termina con
el informe final con el formato de BRIEF-COMUN §8; si no puedes terminar, entrégalo como
parcial.

Notas de esta ronda: <peticiones pendientes de otros carriles, ajustes pedidos por Miki
tras jugar la ronda anterior, tareas pendientes de un informe parcial, o «ninguna»>
```

Ejemplos de sustitución para R1:

| Carril | Directorio de trabajo | Rama activa |
|---|---|---|
| N | `/Users/miki/Desarrollo/GIT/.claude/worktrees/senda-n/PerfectDay` | `perfectday/senda-n-r1` |
| C | `/Users/miki/Desarrollo/GIT/.claude/worktrees/senda-c/PerfectDay` | `perfectday/senda-c-r1` |
| S | `/Users/miki/Desarrollo/GIT/.claude/worktrees/senda-s/PerfectDay` | `perfectday/senda-s-r1` |

## 4. Qué comprobar en cada informe

| Comprobación | Cómo |
|---|---|
| Solo tocó sus ficheros | `git diff --stat` contra la rama de integración y la tabla «Ficheros de tu carril» de su encargo |
| No tocó `rules-core`, `protocol` ni `server` | El mismo `git diff --stat` |
| `package.json` y `pnpm-lock.yaml` | Solo cambian en la rama del carril N de R1 |
| El carril S solo cambió números en `senda.json` | `git diff perfectday/senda...perfectday/senda-s-r<r> -- PerfectDay/packages/content/data/senda.json`: ninguna clave, id ni elemento añadido o quitado; ninguna afinidad, atributo de luz ni `baseId` cambiados |
| La verificación es real | Repetirla en el worktree del agente antes de fusionar |
| Tests anotados como inestables | Repetirlos una vez en el worktree; si fallan de nuevo, son fallos reales |
| Los casos de test tienen evidencia | `ls tests/evidence/<fecha UTC>/` en el worktree del agente; un caso sin carpeta no cuenta |
| Cada caso tiene definición y traza | `python3 tools/validate_okf.py` y `ls tests/cases/TC-4* tests/cases/TC-5*` frente al rango del carril (ESP-009 §1) |
| El contrato sigue siendo el de ESP-009 §3 | Comparar `packages/senda/src/index.ts` y `packages/content/src/senda.ts` con el plan; si cambió con motivo, actualizar ESP-009 |
| No hay alcance extra | Comparar los commits con la tabla de la ronda (ESP-009 §5.3 a §5.5): en R1 no hay malos encuentros, aflicciones recibidas, reliquias ni días perfectos; en R1 y R2 no hay enseñanzas ni catálogo derivado |
| Términos del glosario | `grep -rniE "luz del d[ií]a|recargo de la noche" packages/senda apps/client/src/ui/senda apps/client/src/game/senda packages/content/data/senda.json` no devuelve nada |
| Informe de balance (carril S) | La tabla final está en «Anexos del carril» |

## 5. Puertas de calidad por ronda

| Ronda | Puerta para cerrarla |
|---|---|
| R1 | Miki juega un acto entero (La Marca, con el plazo en el alba del día 2, para que el ocaso, la noche, acampar hasta el alba y la vigilia se puedan dar dentro del acto) y responde: ¿se nota el reloj de la senda?, ¿cambia la batalla según la luz?, ¿se entiende cuándo conviene descansar y lo que cuesta?, ¿las caídas duelen sin frustrar?, ¿apetece seguir? Con sus respuestas se ajusta el diseño antes de R2. Los indicadores de R1 son provisionales y no bastan para cerrar |
| R2 | Si el carril N entrega parcial (es la ronda más grande), se le relanza con lo pendiente antes de abrir C y S. El carril C se lanza en dos partes (§2.2). Indicadores de ESP-008 §14 medidos, incluido el duelo de luz; Miki juega una senda completa de tres días, mide su duración real y responde: ¿los malos encuentros y las penalizaciones se pueden gestionar o deciden la senda?, ¿se llega con margen al plazo? |
| R3 | Si la prueba de concepto de `runCatalog` (catálogo derivado por batalla y luz, ESP-009 §4.4) falla, el carril N se detiene: se le traslada a Miki antes de lanzar C y S. Al final: calibración definitiva, guía de prueba escrita, y decisión de Miki sobre fusionar `perfectday/senda` en la rama principal |

## 6. Reglas de la sesión principal

- Nunca `git push` sin confirmación de Miki. Nunca commits fuera de `PerfectDay/`; `git add` siempre con rutas concretas.
- No usar los puertos 5173 ni 2567. Integración: cliente 5187 y servidor 2587. Carril C: 5191 y 2591.
- Si un agente se detiene por una duda de diseño, la duda se le traslada a Miki; no se resuelve inventando.
- Al cerrar cada ronda, informar a Miki de cuántos casos de test tienen evidencia y en qué rutas, y actualizar `~/.claude/focus/FOCO.md`.
