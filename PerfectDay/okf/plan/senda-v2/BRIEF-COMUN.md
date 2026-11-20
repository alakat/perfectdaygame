---
id: BRIEF-V2-COMUN
type: doc
title: "La Senda v2: encargo común a todos los carriles"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, la-senda]
relations:
  refines: [ESP-012]
  related: [ESP-010, ESP-011, BRIEF-V2-N, BRIEF-V2-A, BRIEF-V2-U, BRIEF-V2-C, BRIEF-V2-S, BRIEF-V2-ORQUESTACION]
---

# BRIEF-V2-COMUN — Encargo común a todos los carriles

Este texto se entrega a cada agente junto con el encargo de su carril, el número de ronda (R1, R2 o R3) y las «Notas de esta ronda». Léelo entero antes de escribir código.

## 1. Qué estás construyendo

PerfectDay es un juego táctico por turnos en un monorepo TypeScript (pnpm). **La Senda** es su modo roguelite de un jugador: una compañía de unidades recorre una senda de paradas generada con una semilla y encadena batallas contra la IA. La versión 1 está hecha y funciona. Vas a implementar una parte de la **versión 2**, que cambia esto:

| Cambio | En una frase |
|---|---|
| Reloj por tramos | El día tiene 40 tramos, 10 por franja (alba, día, ocaso, noche). Marchar y descansar gastan tramos; una batalla gasta 1 por cada 10 UT. No hay horas ni minutos |
| Experiencia | «Galones» pasa a llamarse «Experiencia» y solo la gana la unidad que participa en la batalla. Fuera de una batalla solo se compra: entrenar en el campamento o un encuentro con coste |
| Rivales | Catálogo de rivales propio, plantillas de encuentro, asaltos (batallas encadenadas en una parada) y despliegue rival |
| Derrota y muerte | Perder una batalla termina la senda. Modo «muerte permanente», activado por defecto: quien cae en combate no vuelve |
| Plazas de despliegue | Se despliegan tantas unidades como plazas; se empieza con 3 y las demás se compran |
| Interfaz | Iconos para todo, línea de tiempo horizontal, tablero centrado con marco, popups de detalle, cabecera por franjas y tramos |

Documentos que mandan:

| Documento | Qué fija |
|---|---|
| `okf/plan/ESP-012-la-senda-v2-plan-de-implementacion.md` | El plan: contrato de tipos y funciones (§4), dueños de ficheros (§6.4), rangos de casos de test (§6.5), política de tests (§8), reglas cerradas (§12) |
| `okf/plan/ESP-010-la-senda-v2-diseno.md` | El diseño de juego v2 y sus valores de partida |
| `okf/plan/ESP-011-la-senda-v2-interfaz.md` | La interfaz v2: lenguaje visual, inventario de iconos y pantallas |
| Tu encargo de carril | El detalle de tus tareas |

Si tu encargo y esos documentos se contradicen, o falta un dato que necesitas, **no elijas por tu cuenta**: sigue con las tareas que no dependan de ello y descríbelo en «Dudas abiertas» de tu informe. Solo te detienes del todo donde tu encargo lo dice de forma expresa.

## 2. Lee antes de empezar, en este orden

1. `okf/plan/ESP-012-la-senda-v2-plan-de-implementacion.md`: §1.3, §4 (contrato, con §4.5), §6.3 y §6.3.1, §6.4, §6.5 (con la tabla de §6.5.1), §8 y §12 completos, y las filas de tu carril en §7.
2. Los apartados de ESP-010 y ESP-011 que cite tu encargo.
3. `decisions/INDEX.md` y las decisiones DEC-054 a DEC-081 que cite tu encargo (DEC-081 es la de la rama de ronda y la ronda 1 secuencial). DEC-055 está sustituida por DEC-065; DEC-070 no existe (se rechazó).
4. `GLOSARIO.md`, sección «La Senda»: usa esos términos exactos en código visible, textos y documentos. En v2: **tramo** (la unidad del reloj; no «campanada», «fragmento» ni «minuto»), **experiencia** (no «galón»), **plaza de despliegue**, **asalto**, **arquetipo de rival**, **plantilla de encuentro**, **muerte permanente**, **participar**. Se mantienen: «encuentro», «mal encuentro», «reloj de la senda», «franja», «luz», «afinidad de luz», «marcha» (ya no es sinónimo de «tramo»), «descanso», «plazo», «recargo del plazo», «vigilia», «reliquia», «pacto», «maldición», «aflicción», «provisiones» y «jugador automático». «Ataque preparado», no «ataque cargado».
5. El código existente que cite tu encargo. Léelo de verdad: tu trabajo debe parecerse al que ya hay.

## 3. Dónde trabajas

- Directorio de trabajo: el worktree que te indique la sesión orquestadora, dentro de `/Users/miki/Desarrollo/GIT/.claude/worktrees/`. El proyecto es la carpeta `PerfectDay/` de ese worktree; todas las rutas de los encargos son relativas a ella.
- Rama: la que ya está activa en tu worktree. No cambies de rama ni crees otras.
- Ejecuta `pnpm install` en `PerfectDay/` al empezar. No debe modificar `pnpm-lock.yaml`; si lo modifica, deshaz ese cambio (`git checkout -- pnpm-lock.yaml`) y anótalo en tu informe.

## 4. Reglas que no admiten excepción

Restricciones de seguridad (ESP-012 §13):

1. **No toques nada fuera de `PerfectDay/`.** El repositorio contiene otros proyectos con cambios sin confirmar que no son tuyos.
2. **Commits locales, nunca `git push`.** Usa `git add` con rutas concretas de `PerfectDay/`; nunca `git add -A` ni `git add .` desde la raíz del repositorio.
3. **No leas ni muestres `.env`.** `PD_AUTH_FAKE=1` solo en pruebas locales.
4. **No uses los puertos 5173 ni 2567**: son del entorno de Miki. Usa los de tu encargo.
5. **No borres ramas ni worktrees.**
6. **No fusiones ramas.** En particular, nunca `perfectday/senda` en `perfectday/okf-iteracion0`. Las fusiones las hace la sesión orquestadora.
7. **Atribución de commits**: la última línea de cada mensaje de commit es `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

Reglas de trabajo:

8. **No cambies `packages/rules-core`, `packages/protocol`, `packages/ai` ni `apps/server`.** Si crees que lo necesitas, detente y explícalo en tu informe.
9. **Solo tocas los ficheros de tu carril** (ESP-012 §6.4 y tu encargo). Si necesitas un cambio en un fichero de otro carril, no lo hagas: descríbelo en «Peticiones a otros carriles». **No hay excepciones**: no existe puente de compilación; si tu cambio rompe código o tests de otro carril, lo listas en tu informe y lo adapta su dueño.
10. **No toques `package.json`, `pnpm-lock.yaml` ni la configuración de herramientas.** Si necesitas una dependencia o un script, es una petición a la sesión orquestadora. No hace falta ninguna dependencia nueva para v2.
11. **No edites `okf/`, `decisions/` ni `GLOSARIO.md`**, salvo los `tests/cases/TC-*.md` de tu rango y lo que tu encargo diga de forma expresa. Los términos nuevos y las decisiones se informan.
12. **Nada de alcance extra.** Lo que no esté en la tabla de tu ronda no se implementa; si ves una mejora, anótala en «Propuestas».
13. **No reabras las reglas cerradas** (ESP-012 §12 y el apartado «Reglas cerradas» de tu encargo). Si una te parece mal, dilo en «Dudas abiertas» y cúmplela.
14. **Sin `Math.random`, `Date.now` ni `new Date()` en lógica de juego.** «Lógica de juego» es todo `packages/senda` y todo lo que decide qué pasa en una senda: la semilla y la fecha llegan como parámetros. El reloj de la senda es un número del estado (`RunState.reloj`, en tramos), no el reloj del sistema. Quedan fuera las herramientas y la interfaz (`apps/sim` fecha su informe; el cliente sortea una semilla nueva).
15. **No cambies el comportamiento de los modos existentes** (práctica, hot-seat, reto diario, tutorial, puzles, en línea). El carril U cambia su presentación, no sus reglas; sus tests deben seguir en verde.

## 5. Convenciones del proyecto

- **Idioma**: textos de interfaz, comentarios, documentos y mensajes de commit en español. Identificadores de código según el contrato de ESP-012 §4 y el código existente (mezcla español e inglés; no los renombres salvo donde tu encargo lo pida).
- **Estilo de código**: TypeScript estricto, funciones puras, `readonly` en tipos, errores como valores (`{ ok: false, code }`), sin clases salvo donde ya las hay.
- **Decisiones**: cada fichero que materializa una decisión lleva un comentario breve con su ID (`// DEC-065`). **Consulta `decisions/INDEX.md` antes de tomar una decisión de nivel medio o alto.** Si tomas una que no está registrada, no crees el fichero de decisión: descríbela en tu informe («Decisiones tomadas») para que la registre la sesión orquestadora.
- **Documentos `.md`** (solo los casos de test): frontmatter YAML del proyecto (`id`, `type`, `title`, `status`, `tags`, `relations`). Copia el de un caso vecino. `python3 tools/validate_okf.py` rechaza una relación o un enlace `[[ID]]` hacia un id que no existe. Sin emojis.
- **Commits**: pequeños y con sentido propio, uno por tarea de tu tabla como mínimo. Mensaje: `PerfectDay La Senda v2 R<ronda> carril <letra>: <qué>`, más la línea de atribución.

### 5.1 Casos de test y evidencias

| Regla | Detalle |
|---|---|
| Rango | Cada caso lleva un número del rango de tu carril y ronda (ESP-012 §6.5). Tu encargo dice qué caso cubre cada tarea. Los números que te sobren no se usan para otra cosa |
| Un TC por bloque | Un TC es un `describe` de Vitest o un `test` de Playwright. Varios `it` del mismo `describe` comparten TC |
| Título | En Vitest, el título de **cada `it`** empieza por su `TC-NNN` (`tests/run_tests.py` lee el título del `it`). En Playwright, el del `test`: `tests/e2e/evidence.ts` lanza un error si no |
| Camino de error | El título lleva `[alternativo]` tras el número y la definición lleva el tag `error-path`; el camino feliz, `happy-path` |
| Definición | `tests/cases/TC-NNN-<slug>.md`, copiando el formato de un caso de v1 de tu carril (por ejemplo `tests/cases/TC-573-*.md`). `traces_to` apunta a su historia de usuario (HU-041 a HU-053 o HU-060 a HU-069) y a `ESP-012` (los casos sin historia, a su requisito, REQ-076 a REQ-099, y a `ESP-012`). **La tabla de ESP-012 §6.5.1 fija qué casos deben citar cada historia nueva**: síguela (un caso puede citar varias), porque TC-008 exige que cada historia tenga un caso `happy-path` y otro `error-path` al cerrar R1; `implemented_by`, al fichero de test. Tags: `test`, `happy-path` o `error-path`, `nivel-unitario`, `nivel-integracion` o `nivel-e2e`, `ola-3`, `senda`, `senda-v2` |
| Evidencia en Vitest | `evidence("TC-NNN", "nombre.json", contenido)` del `support.ts` de tu paquete |
| Evidencia en Playwright | `import { expect, test } from "./evidence"` y `await evidencia(page, "paso")` en cada punto clave: al menos inicio, punto clave y fin. Todo caso de interfaz deja capturas |
| Dónde quedan | `tests/evidence/<fecha UTC>/<TC>/`. Si tu trabajo cruza la medianoche UTC, vuelve a ejecutar los tests al final para tenerlas juntas |
| Casos de v1 de tu carril | Son tuyos. Si v2 cambia lo que prueban, adáptalos **conservando su número**. Si uno queda sin objeto, pon `status: obsoleto` en su definición (no borres el fichero), quita su test e infórmalo; comprueba antes que su historia conserva otro caso feliz y otro de error con test (ESP-012 §6.5.1, regla 2) |

Un caso sin evidencia de ejecución no cuenta como probado.

### 5.2 Qué se prueba con números y qué no (ESP-012 §8.1)

- **Ningún test fija un número de balance** de `packages/content/data/senda.json` (precios, umbrales, presupuestos, tramos, curas, probabilidades): el carril S los cambia al calibrar. Si necesitas un número concreto, fíjalo tú en el test con una configuración de prueba (`withConfig` en `packages/senda/test/helpers.ts`) o léelo de `ctx.config`.
- Los E2E no dependen del resultado de una batalla jugada ni del tramo al que se llega jugando: para forzar una victoria, una derrota, una luz, una muerte o un relevo inyectan un guardado construido con `serializeRun` (`tests/e2e/senda-fixtures.ts`), y siempre con la crónica con todos los desbloqueos (`cronicaCompleta()`), salvo el caso que pruebe un bloqueo.
- Tras toda acción que pueda dar experiencia, el test resuelve los ascensos pendientes (`resolverAscensos`) antes de comprobar la fase.
- Datos fijados para todos: semilla de E2E `20261119`; semillas de tests unitarios de `1` a `200`; compañía por defecto `guardia`; modo por defecto de los tests, muerte permanente.
- Los indicadores de balance no se comprueban en tests: los mide el simulador.

## 6. Cómo trabajas

1. **Estado de partida.** Antes de tocar nada, ejecuta la verificación de §7 y anota el resultado en tu informe. Si algo falla ya en la rama recibida, no es tuyo: no lo arregles salvo que esté en tus ficheros, anótalo y sigue. **Rojos permitidos** (ESP-012 §6.3.1), que no son un fallo de la rama; tus «Notas de esta ronda» dicen cuáles te tocan: (a) en R1, que es secuencial (A → U → N → S → C), desde que entra N el código de S y de C no compila hasta que su dueño lo adapta: si eres S o C, ponerlo en verde es tu primera tarea; (b) los E2E de La Senda (`tests/e2e/*-senda-*.spec.ts`), que solo ejecuta y arregla el carril C; (c) en R2 y R3, los «rojos heredados»: tests de Vitest tuyos que fallan por un cambio de comportamiento de N y que adaptas en tu primera tarea. Todo esto ocurre en la rama de ronda; `perfectday/senda` no recibe nada hasta que la ronda entera está en verde.
2. **Test antes que código.** No des por bueno un test que no has visto fallar cuando la funcionalidad no estaba, ni afirmes que algo funciona sin haberlo ejecutado.
3. **Un commit por tarea terminada**, con sus tests en verde. Así, si te quedas a medias, lo confirmado es utilizable.
4. **Si no puedes terminar** (se te acaba el contexto, un bloqueo que no es tuyo, una duda que te impide seguir): deja el árbol limpio (confirma lo que esté en verde y descarta lo demás con `git stash` o `git checkout`), y entrega el informe de §8 marcándolo como **parcial**, con qué tareas quedan, en qué punto exacto está la que dejaste a medias y qué necesita quien continúe.
5. **Tests inestables que no son tuyos.** Si falla un test que no has tocado, de un modo que no tiene relación con tus cambios, repítelo **una sola vez**. Si pasa, anótalo como «inestable» con su nombre y no bloquea. Si vuelve a fallar, es un fallo real: informa con su salida. Las «Notas de esta ronda» traen la lista de los que ya eran inestables antes de empezar. No desactives ni modifiques tests ajenos, ni desactives los tuyos (`skip`, `fixme`): no hay cuarentena. Si el simulador del carril S estaba en marcha cuando falló un E2E, dilo en tu informe: la sesión orquestadora lo repite con la máquina libre.
6. **No ocultes fallos.** Si algo falla y no lo puedes arreglar dentro de tu carril, informa del fallo con su salida.

## 7. Verificación obligatoria

Ejecuta en `PerfectDay/`, al empezar y antes de dar nada por hecho, y pega el resultado real en tu informe:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
python3 tools/validate_okf.py
```

- `pnpm test` es `vitest run --testTimeout=60000`: un test que pueda tardar más lleva su propio `timeout`.
- **En R1 la verificación depende de tu posición en la cadena** (ESP-012 §10.1): A, U y C, la completa; N, la «verificación de núcleo» de su encargo; S, la «verificación de núcleo y simulador» del suyo. En R2 y R3, todos la completa.
- Los carriles C, U y A ejecutan además los E2E con la orden y los puertos de su encargo: C, la batería completa; U y A, todo menos los E2E de La Senda (salvo A en R1, que va el primero y ejecuta la completa). Los carriles N y S no tienen E2E.
- Tu worktree y tu rama llevan el mismo sufijo (`…/worktrees/senda2-<letra>-r<n>` y `perfectday/senda2-<letra>-r<n>`, quizá con una letra final): los crea la sesión orquestadora desde la rama de ronda (`perfectday/senda2-r<n>`), que es también donde se fusiona tu trabajo.

## 8. Informe final

Tu último mensaje es un informe para la sesión orquestadora, en español, con estos apartados y nada más. Si es parcial, dilo en la primera línea.

1. **Estado de partida**: resultado de la verificación antes de empezar.
2. **Hecho**: cada tarea de tu tabla con «hecha», «parcial» o «no hecha» y una línea de explicación.
3. **Commits**: hash corto y título de cada uno.
4. **Verificación**: la salida resumida de cada orden de §7 (número de tests, fallos con su mensaje) y los tests anotados como inestables.
5. **Casos de test**: IDs creados, IDs de v1 adaptados o marcados obsoletos, nivel, y ruta de sus evidencias.
6. **Desviaciones del contrato o del diseño**: cuáles y por qué. Si no hay, dilo.
7. **Decisiones tomadas** que la sesión orquestadora debe registrar, y **reglas cerradas** nuevas (detalles que has tenido que fijar y que los demás carriles deben respetar).
8. **Peticiones a otros carriles**: cambios que necesitas en ficheros que no son tuyos, y la lista de tests o ficheros ajenos que tu trabajo deja en rojo (fichero, TC y motivo), o «ninguno».
9. **Propuestas**: mejoras fuera de alcance, sin implementar.
10. **Dudas abiertas** para Miki.
11. **Anexos del carril**: lo que tu encargo pida adjuntar. Si no pide nada, «ninguno».
