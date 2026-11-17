---
id: ESP-003
type: especificacion
title: Plan de trabajo de la iteración 1 de desarrollo
status: borrador
tags: [plan, roadmap, mvp]
relations:
  refines: [ESP-001]
  traces_to: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008, REQ-009, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-020, REQ-021, REQ-022, REQ-023, REQ-024, REQ-025, REQ-030, REQ-031, REQ-032, REQ-033, REQ-034, REQ-035, REQ-036, REQ-037, REQ-038, REQ-039, REQ-040, REQ-041, REQ-050, REQ-051, REQ-060, REQ-061, REQ-062, REQ-063, REQ-064, REQ-065, REQ-070, REQ-071, REQ-072, REQ-073, REQ-074]
  related: [DEC-012, DEC-002, ESP-002, ESP-004, FEAT-001]
---

# ESP-003 — Plan de trabajo

Iteración 0 (esta) = análisis y plan. Iteración 1 de desarrollo = MVP de [[DEC-012]]: **multijugador 1v1 online + creación de unidades + partida contra IA**, sobre la pila de [[ESP-001]].

## 1. Fases e hitos

```mermaid
flowchart LR
  F0["F0 Sprint Zero<br/>monorepo, CI, evidencias, HU<br/>~4 j"] --> F1A["F1-A Contenido<br/>esquema + migración<br/>~4 j"]
  F0 --> F1B["F1-B Núcleo de reglas<br/>+ RNG + simulador<br/>~8 j"]
  F1A --> H1(("H1"))
  F1B --> H1
  H1 --> F2["F2 Vertical slice<br/>spike + sala + protocolo + tablero<br/>~9 j"]
  F2 --> H2(("H2"))
  H2 --> F3S["F3-S Servidor<br/>cuentas, lobby, chat, preparación, ejército<br/>~6 j"]
  H2 --> F3C["F3-C Cliente<br/>UI completa + bot IA + mapas<br/>~5 j"]
  F3S --> H3(("H3"))
  F3C --> H3
  H3 --> F4["F4 Creación de unidades<br/>API, editor, point-buy, hechizos<br/>~8 j"]
  F4 --> H4(("H4"))
  F0 --> ART["ART Carril de arte (paralelo)<br/>hoja de estilo + pixel art IA<br/>~6 j"]
  ART --> H3
  H4 --> F5["F5 Cierre<br/>seguridad, despliegue, playtest<br/>~4 j"]
  F5 --> H5(("H5"))
```

Estimación total: **~52,5 jornadas ideales** (±30 %), incluido el carril de arte ([[DEC-019]]) y OAuth ([[DEC-017]]). Con dedicación hobby de baja prioridad, varios meses: por eso cada hito es jugable o verificable por sí mismo y permite parar y retomar.

| Hito | "Hecho" (incluye probado, con evidencias) | Requisitos |
|---|---|---|
| **H1** Simulación determinista | `apps/sim` juega IA contra IA con el catálogo migrado; misma semilla → mismo registro de eventos; tests golden de todas las fórmulas de [[ANA-004]] en verde | REQ-001..009, 011, 012, 013, 014, 020, 021, 025, 041 (IA en el simulador), 050 |
| **H2** Vertical slice | Dos navegadores completan una partida 1v1 (2 unidades fijas por bando) contra el servidor autoritativo; intención inválida rechazada; reconexión a mitad de partida; repetición determinista; E2E Playwright con capturas | REQ-030, 035, 036, 039, 060, 061 |
| **H3** Alfa jugable | Login OAuth (Google y Discord), lobby, salas pública/privada, chat, preparación con cancelación y timeout, ejército validado en servidor, despliegue por zonas, 3 mapas Tiled, partida contra IA, interfaz completa con el pixel art aprobado | REQ-031..034, 037, 038, 040, 041, 051, 062..064, 065 |
| **H4** Creación de unidades | Un jugador crea en el editor una unidad nueva (con arma nueva), el servidor la valida y calcula su coste mínimo, queda publicada en el catálogo compartido y otro jugador la usa en una partida online ([[DEC-016]]); una unidad inválida se rechaza con motivo | REQ-010, 022, 023, 024 |
| **H5** Iteración cerrada | Despliegue Docker, revisión de seguridad, informe de tests con evidencias, **Miki la prueba jugando** | REQ-070..074 |

## 2. Tareas por fase

| ID | Tarea | Fase | Paralelizable | Jornadas |
|---|---|---|---|---:|
| T0.1 | Monorepo pnpm, TS estricto, ESLint/Prettier, Vitest, GitHub Actions | F0 | — | 1 |
| T0.2 | Playwright + recolector de evidencias → `tests/evidence/<fecha>/<TC>/` + `tests/results/report.html` | F0 | sí | 1 |
| T0.3 | Redactar HU de la iteración 1 (plantilla HU) a partir de los REQ, con casos TC de happy path y error | F0 | sí | 1,5 |
| T0.4 | Docker Compose "hola mundo" con healthcheck | F0 | sí | 0,5 |
| TA.1 | Hoja de estilo pixel art (paleta, tile, perspectiva, contorno) + pruebas; **aprobación de Miki** | ART | carril ART | 1,5 |
| TA.2 | Tiles de terreno con transiciones (auto-tiling) | ART | carril ART | 1 |
| TA.3 | Sprites por clase de unidad (7 clases × 2 bandos) e iconos de acciones, estados y apoyos | ART | carril ART | 2,5 |
| TA.4 | Biblioteca y manifiesto de arte versionados + integración en cliente | ART | carril ART | 1 |
| T1.1 | Esquema de contenido Zod (primitivas de [[ESP-004]]) + validador de referencias | F1 | carril A | 2 |
| T1.2 | `migrate-properties`: catálogo original → JSON + informe de diferencias | F1 | carril A | 1,5 |
| T1.3 | Mapa 10×10 original → Tiled JSON + cargador | F1 | carril A | 0,5 |
| T1.4 | rules-core: estado, pila de activación, UT/iniciativa, RNG con semilla | F1 | carril B | 2 |
| T1.5 | rules-core: movimiento, alcances, combate, contraataque, ataques preparados | F1 | carril B | 3 |
| T1.6 | rules-core: apoyos, estados, muerte, condiciones de victoria, progresión por rango | F1 | carril B | 2 |
| T1.6b | rules-core: «¡A por ellos!» (tirada en servidor, 3 intentos, penalización en UT) ([[REQ-012]]) | F1 | carril B | 0,5 |
| T1.7 | `apps/sim` + IA heurística sobre rules-core + test de determinismo | F1 | tras A y B | 1 |
| T2.0 | Spike Colyseus frente a Nakama (criterios: reglas compartidas, reconexión, coste); registrar decisión | F2 | — | 2 |
| T2.1 | `protocol`: intenciones, eventos, errores, versión | F2 | — | 1 |
| T2.2 | Sala autoritativa: cola serie, decide/apply, registro de eventos, reconexión | F2 | — | 3 |
| T2.3 | Cliente mínimo: tablero Phaser, resaltados, botones de acción, pila visible | F2 | sí | 3 |
| T3.1 | Login OAuth (Google, Discord) + proveedor falso solo en test + API Fastify + SQLite/Drizzle | F3 | carril S | 2,5 |
| T3.2 | Lobby, salas pública/privada, chat, máquina de estados de preparación con timeouts | F3 | carril S | 3 |
| T3.3 | Creación de ejército (presupuesto, reglas de composición) y despliegue por zonas, validados en servidor | F3 | carril S | 1,5 |
| T3.4 | UI: lobby, ejército, despliegue, ficha, barra de UT, registro de combate | F3 | carril C | 3 |
| T3.5 | Bot IA como cliente de sala | F3 | carril C | 1 |
| T3.6 | 2 mapas Tiled nuevos | F3 | sí | 0,5 |
| T4.1 | API de unidades del jugador + validación + versionado | F4 | carril S | 1,5 |
| T4.2 | Fórmula point-buy + calibración con `apps/sim` sobre las 8 unidades originales | F4 | carril S | 1,5 |
| T4.3 | Editor de unidades (formularios desde esquema, previsualización de alcances, calculadora de daño, selector de sprite e icono) | F4 | carril C | 3,5 |
| T4.5 | Catálogo compartido: publicación, autoría, versiones inmutables, filtro de nombres | F4 | carril S | 1 |
| T4.4 | Hechizos (si no entraron en F1) | F4 | carril S | 1,5 |
| T5.1 | Revisión de seguridad (límites, validaciones, hash de contraseñas) | F5 | — | 1 |
| T5.2 | Despliegue en un host pequeño + guía | F5 | — | 1 |
| T5.3 | Informe final de tests con evidencias + playtest de Miki + bugs | F5 | — | 2 |

### Estado de F0 (2026-11-15)

| Tarea | Estado | Resultado |
|---|---|---|
| T0.1 | hecha | Monorepo pnpm (`apps/server`, `apps/client`, `apps/sim`, `packages/rules-core`, `packages/content`, `packages/protocol`), TS estricto, ESLint, Prettier, Vitest, CI en `.github/workflows/perfectday.yml` de la raíz del repositorio ([[DEC-022]]) |
| T0.2 | hecha | Playwright con fixture de evidencias y reporter; informe único en `tests/run_tests.py` ([[DEC-023]]) |
| T0.3 | hecha | 40 HU en `okf/hu/` y 83 TC (TC-100..182) generados por `tools/gen_hu.py` ([[DEC-024]]) |
| T0.4 | hecha | `compose.yaml` + `deploy/` con healthchecks; TC-022 PASS (servidor y cliente healthy, /api/health vía nginx) |

### Estado de F1 (2026-11-16): hito H1 alcanzado

| Tarea | Estado | Resultado |
|---|---|---|
| T1.1-T1.3 (carril A) | hechas | Esquema de autoría Zod y `loadCatalog`, migración del contenido original a `catalog.json` con informe de diferencias, mapa 10×10 en Tiled y cargador ([[DEC-025]], [[DEC-026]]) |
| T1.4-T1.6b (carril B) | hechas | `rules-core` puro: RNG sfc32, pila de activación, movimiento, combate, contraataque, ataques preparados, apoyos, estados, hechizos, rangos, «¡A por ellos!», repetición ([[DEC-027]]) |
| T1.7 | hecha | `packages/ai` (IA heurística con evaluadores) + `apps/sim`: 100 partidas IA contra IA con el catálogo migrado, todas terminadas, deterministas (48/52 victorias en espejo) ([[DEC-028]]) |

Miki aprobó [[DEC-026]] (valores nuevos de contenido) y [[DEC-027]] (reglas de resolución) el 2026-11-16. Casos cubiertos solo en el núcleo o en parte (completan en F2/F3): TC-103, TC-105, TC-122 (parte servidor), TC-125, TC-137, TC-138, TC-139 (resto de mapas).

### Estado de F2 (2026-11-16): hito H2 alcanzado

| Tarea | Estado | Resultado |
|---|---|---|
| T2.0 | hecha | Spike con prototipos reales: Colyseus 35/40 frente a Nakama 30/40 ([[ESP-005]], [[DEC-029]]) |
| T2.1 | hecha | Mensajes del protocolo con esquema: seis intenciones, resync, mensajes del servidor y errores |
| T2.2 | hecha | Sala autoritativa Colyseus: cola serie, idempotencia, reconexión con derrota por abandono, registro y repetición ([[DEC-031]]); semilla oculta a los clientes ([[DEC-032]]) |
| T2.3 | hecha | Cliente con tablero Phaser, resaltados, pila visible, registro de combate; transporte intercambiable local/remoto ([[DEC-030]]) |

H2 comprobado: dos navegadores completan una partida 1v1 contra el servidor (TC-141), un jugador sale y vuelve al estado exacto mientras el rival ve el aviso de desconexión (TC-146), las intenciones inválidas se rechazan (TC-142, TC-143), la repetición es determinista (TC-144) y la partida funciona detrás de nginx en Docker. Los jugadores entran con nombre: OAuth llega en F3 (TC-141 y TC-146 se repetirán con el proveedor OAuth falso). Fallo menor conocido: aviso de React «Maximum update depth exceeded» solo con IA y animación a velocidad cero (`ia=0&anim=0`), sin efecto en el juego.

**2026-11-17: H2 cerrado.** Miki probó el vertical slice (partida 1v1 en línea, reconexión, rechazo de intenciones inválidas, «IA juega por mí», práctica y hot-seat): todo correcto.

### Estado de F3 (2026-11-16): integrada, H3 pendiente de cierre

| Tarea | Estado | Resultado |
|---|---|---|
| T3.1 | hecha | Cuentas OAuth Google/Discord (arctic), sesión, token de juego, proveedor falso solo en test, SQLite ([[DEC-033]]) |
| T3.2 | hecha | Lobby en tiempo real con chat; máquina de estados de preparación con tiempos límite y cancelación ([[DEC-034]], aprobada 2026-11-17) |
| T3.3 | hecha | Ejército y despliegue validados en servidor con módulo compartido con el cliente |
| T3.4 | hecha | Pantallas de cuenta, lobby, sala, ejército, mapa, despliegue y chat; ficha de unidad, barra de UT, registro completo ([[DEC-035]]) |
| T3.5 | hecha | Bot de IA como asiento de sala |
| T3.6 | hecha | Mapas `vado-12x9` y `colinas-14x10` |

E2E contra el servidor real estables (TC-141, TC-146, TC-162, 4/4 ejecuciones). Para cerrar H3 faltan: credenciales OAuth reales (Miki), revisión de [[DEC-034]], una ejecución completa de la batería con la máquina descargada (los E2E del cliente con Phaser son sensibles a la carga) y la prueba de Miki. El pixel art queda aparcado hasta cerrar el estilo visual de EDV (decisión de Miki del 2026-11-16): H3 se cierra con arte generado en código.

**2026-11-17:** Miki probó F3 jugando (cuenta, lobby, chat, salas pública y privada, cancelación, tiempos límite, validación de ejército, 3 mapas, despliegue manual y automático, partida contra la IA, interfaz): todo correcto. [[DEC-034]] aprobada el mismo día. Login real con Google y Discord probado por Miki (2026-11-17; arreglo: `pnpm dev` carga `.env` y la portada avisa sin proveedores, TC-300). Batería completa con la máquina descargada (`pnpm check`, 2026-11-17): 202/202 tests unitarios y de integración, 28/28 E2E (TC-164 y TC-158 pasan al reintento, marcados flaky). **Hito H3 cerrado.** Tras el cierre se corrige el aviso de React «Maximum update depth exceeded» de F2 (causa: reinicio de la selección en un `useEffect` en cada activación; TC-301); segunda batería: 202/202 y 29/29 E2E sin inestables.

### Estado de F4 (2026-11-17)

Plan detallado en [[ESP-006]]. Dos carriles en paralelo (S: servidor y reglas; C: cliente y editor) e integración.

| Tarea | Estado | Resultado |
|---|---|---|
| T4.1 | hecha | API de unidades (`/catalog`, `/units/validate`, `/units`, `/units/:id`, `/units/mine`, versiones) con sesión, validación completa del paquete de unidad, límite de tamaño y versiones inmutables en `unit_versions` ([[DEC-037]]) |
| T4.2 | hecha | Point-buy en datos con coste mínimo y desglose compartidos por servidor y editor; límites de balance; calibración con duelos IA asimétricos: las 8 originales a ±15 % ([[DEC-038]]) |
| T4.3 | hecha | Editor de unidades: formularios generados del esquema Zod ([[DEC-040]]), armas/hechizos/apoyos nuevos, rejilla 9×9, calculadora de daño, coste mínimo en vivo, errores del servidor por campo, versiones; biblioteca de sprites procedural ([[DEC-039]]) |
| T4.4 | hecha | `castUt` por hechizo en el núcleo y en la barra de coste en UT; el mago lanza `spell.magic_missile`; la IA usa hechizos de daño y de estado |
| T4.5 | hecha | Catálogo vigente con hash y ETag, recálculo al publicar sin reiniciar, instantánea de catálogo por preparación, revalidación del ejército al empezar y repetición por hash ([[DEC-036]]) |

**Integración (2026-11-17).** H4 contra el servidor real con dos navegadores y el proveedor de identidad falso: una cuenta crea una unidad con un arma nueva, la publica y la otra la usa en una partida completa (TC-340); unidad inválida rechazada con los motivos del servidor junto a su campo (TC-341); paquetes manipulados enviados a la API → 422 con motivos y versión de un no autor → 403 (TC-342). Arreglos al integrar: la barra de coste en UT usa `castCost` (respeta `castUt`); el editor mostraba «Corrige los campos» en vez del coste mínimo justo cuando el coste declarado era insuficiente, y «Ajustar al mínimo» no llegaba a aparecer (el carril S añadió el mínimo al resultado con errores y el editor lo ignoraba); la ficha de unidad cambiaba de alto al señalar en la pila y desplazaba la pila bajo el ratón (TC-164); TC-131 y TC-335 ajustados al point-buy real (límite de alcance 40 casillas y coste ajustado al mínimo); TC-150 robustecido (la sala tarda ~1 s en pintarse en el servidor de desarrollo). Herramientas OKF: `gen_decisiones.py` incluye en el índice las decisiones escritas a mano y respeta la aprobación de [[DEC-034]]; `gen_hu.py` conserva TC-131/TC-132 implementados (TC-006 vuelve a pasar); el sitio HTML del OKF ya no excluye los descriptores de data sets (TC-007).

Batería (`pnpm check`, 2026-11-17): 259/259 tests unitarios y de integración, 41/41 E2E sin inestables; `python3 tests/run_tests.py`: 114/115 PASS, 0 FAIL (TC-022 no ejecutado: Docker parado), informe en `tests/results/report.html`. 41 casos de F4 con evidencia en `tests/evidence/2026-11-17/`: TC-119, TC-120, TC-131..TC-136, TC-168 (castUt), TC-302..TC-312, TC-314, TC-315, TC-320..TC-335 y TC-340..TC-342.

**H4 pendiente de la prueba de Miki y de su revisión de [[DEC-036]]..[[DEC-040]]** (guía en `tests/README.md`, «Probarlo tú (F4: editor de unidades)»).

## 3. Forma de trabajo (con agentes)

- **Flujo**: cada fase arranca con su plan detallado (skill `superpowers:writing-plans`) y se ejecuta con TDD (`superpowers:test-driven-development`); opcionalmente con el flujo SDD de Spec Forge (`/sf:*`) si se quieren gates con scoring.
- **Carriles en paralelo**: F1 (A contenido / B reglas) y F3–F4 (S servidor / C cliente) se ejecutan con subagentes en worktrees separados (`superpowers:using-git-worktrees`), integrando al cierre de cada hito.
- **Evidencias**: cada hito cierra con su informe en `tests/results/report.html` y el recuento de casos con evidencia.
- **Registro**: cada hito o cambio de rumbo se anota en el registro de acciones ([[ACC-001]]) y las decisiones nuevas en `decisions/`.

## 4. Decisiones de Miki (2026-11-07 y 2026-11-15)

Las preguntas abiertas de la iteración 0 quedan resueltas:

| # | Pregunta | Respuesta | Decisión |
|---|---|---|---|
| 1 | ¿Bugs de reglas intencionales (lanza, área de hechizo, PM)? | Ninguno: se corrigen los tres | [[DEC-007]] |
| 2 | Línea de visión y bloqueo por terreno | Se mantiene desactivada, como en el original | [[DEC-014]] |
| 3 | Coste del movimiento | Fijo, como en el original | [[DEC-015]] |
| 4 | Unidades de jugador | Compartidas libremente (con validación, point-buy, autoría y versiones) | [[DEC-016]] |
| 5 | Identidad en el MVP | OAuth (Google y Discord) desde el inicio, sin invitados | [[DEC-017]] |
| 6 | BUG-012, BUG-019, BUG-021 | Se corrigen los tres; el daño se muestra como entero (121, no 1,21) | [[DEC-018]] |
| 7 | Estilo visual | Pixel art generado con IA desde la iteración 1 | [[DEC-019]] |

El 2026-11-15 Miki aprobó el resto de decisiones (DEC-001..006, 008..013) con dos ajustes: «¡A por ellos!» entra en el MVP ([[DEC-012]]) y la vista es 2D, cenital en el MVP e isométrica después, nunca 3D ([[DEC-020]]). El proyecto vive en el repositorio local GIT ([[DEC-021]]).

## 5. Iteración 2 (candidatos)

Misiones con contenido real ([[REQ-042]]), generador procedural de mapas ([[REQ-052]]), vista isométrica 2D con su tanda de sprites ([[DEC-020]]), enciclopedia autogenerada ([[REQ-026]]), visor de repeticiones, ranking/historial, IA utility/MCTS, arte definitivo, balance asistido por simulación y LLM (ver OPP-010 en el registro de crecimiento).
