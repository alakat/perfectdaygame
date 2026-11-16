---
id: ESP-005
type: especificacion
title: Spike de servidor autoritativo (Colyseus frente a Nakama)
status: vigente
tags: [plan, spike, multijugador, servidor, colyseus, nakama]
relations:
  refines: [ESP-001]
  related: [DEC-002, DEC-003, DEC-009]
  traces_to: [REQ-030, REQ-036, REQ-038]
  implemented_by: [spikes/colyseus/src/MatchRoom.ts, spikes/colyseus/src/FakePlayer.ts, spikes/colyseus/src/run-e2e.ts, spikes/nakama/src/match.ts, spikes/nakama/build.ts, spikes/nakama/src/client-e2e.ts]
---

# ESP-005 — Spike de servidor autoritativo: Colyseus frente a Nakama

Tarea T2.0 de [[ESP-003]]. Objetivo: confirmar o sustituir [[DEC-002]] (servidor de salas Colyseus) frente a Nakama con prototipos que ejecutan el núcleo de reglas real (`rules-core`) en el servidor, juegan partidas completas con la IA ([[DEC-028]]) y comprueban reconexión ([[REQ-036]]) y determinismo ([[DEC-009]]). Fecha: 2026-11-16. Esfuerzo real: una sesión (bastante menos que las 2 jornadas previstas).

## 1. Método

Mismo escenario en los dos servidores, con el catálogo migrado y el mapa `original-10x10.tmj`, ejércitos espejo de 5 unidades (`mirrorArmies`) y semilla 7:

1. Dos clientes falsos Node (A y B) se unen a una partida 1v1. Cada cliente reconstruye el estado **solo a partir de los eventos de dominio** que recibe y, cuando le toca, elige su intención con `chooseIntent` de `packages/ai`.
2. El servidor procesa las intenciones en serie: valida el sobre con Zod, comprueba que la unidad es del bando del emisor, ejecuta `step()` (decide + apply + advance), guarda los eventos en un registro en memoria con instantáneas cada 20 eventos y los difunde por **mensajes** (no por estado sincronizado).
3. Se envían intenciones inválidas: esquema roto, unidad del rival, destino fuera del campo, arma inexistente, partida equivocada, jugar fuera de la propia activación y `seq` duplicada.
4. B se cae a mitad (índice 81), pierde su copia local (simula recargar la pestaña), vuelve y pide resincronización: recibe la instantánea más reciente y los eventos posteriores.
5. Al terminar se comprueba: `replay(registro del servidor)` = estado final del servidor = estado local de A = estado local de B, y el registro del servidor es idéntico (hash) al de `simulate()` ejecutado en Node con la misma semilla.
6. Carga: 25 partidas simultáneas (50 clientes) jugadas hasta el final.

Cómo lanzarlo:

```bash
# Colyseus (no necesita Docker): levanta el servidor en un proceso hijo y ejecuta los escenarios
cd spikes/colyseus && pnpm install --ignore-workspace && EVIDENCE_DIR=<ruta> pnpm e2e
# Nakama (Docker): empaqueta el módulo, levanta Nakama + PostgreSQL y ejecuta los clientes
cd spikes/nakama && pnpm install --ignore-workspace && pnpm build glue es2020 slim && docker compose up -d
BUNDLE=slim TICK_RATE=20 EVIDENCE_DIR=<ruta> pnpm e2e && pnpm exec tsx src/measure.ts 10
```

Los spikes viven fuera del workspace pnpm (`spikes/*`), consumen `packages/*` con `link:` y no modifican ningún paquete. Entorno de medida: macOS (Apple Silicon), Node 25.6.1 local (el proyecto fija Node 24; Colyseus exige ≥ 22), Docker 29.6.1.

## 2. Resultados medidos

### 2.1 Colyseus 0.18 — 18/18 comprobaciones OK

Versiones: `@colyseus/core` 0.18.28, `@colyseus/ws-transport` 0.18.5, `@colyseus/schema` 5.0.48, `@colyseus/sdk` 0.18.10 (cliente; `colyseus.js` se quedó en 0.16).

| Medida | Valor |
|---|---|
| Partida completa S1 (209 eventos, 99 intenciones aceptadas, incluida una pausa de 1,5 s por la caída de B) | 2,2-2,3 s |
| Tiempo de servidor por intención (validar + `step` + registrar + difundir) | media 0,2-1,5 ms; p99 9-16 ms en solitario, hasta 57 ms con 25 salas a la vez |
| 25 partidas simultáneas (4.722 eventos) | 2,7-11,5 s según la carga de la máquina (2,7 s en la ejecución final, sin otros procesos), todas coherentes |
| Memoria del proceso servidor (con `tsx`, sin empaquetar) | 110-125 MB RSS |
| Arranque del servidor (`listen`) | 7-55 ms; proceso Node + `tsx` completo 0,8-6,7 s |
| Determinismo: registro del servidor = `simulate()` local | sí (209 eventos, mismo hash) |
| Reconexión con token y cliente nuevo (B) | sí: instantánea en el índice 81 + eventos posteriores; estado final idéntico |
| Reconexión automática del SDK (A) | sí: el SDK reconecta solo (`onReconnect`) y el cliente pide la resincronización |
| Ventana caducada (1 s, vuelta a los 2,5 s) | rechazada: `reconnection token invalid or expired.` |
| Rechazos | `MENSAJE_INVALIDO`, `NO_ES_TU_UNIDAD`, `FUERA_DEL_CAMPO`, `ACCION_INVALIDA`, `PARTIDA_DESCONOCIDA`, `NO_ES_SU_ACTIVACION`; `seq` duplicada → ack idempotente sin reaplicar |

Hallazgos (todos con evidencia en los logs):

- **La validación nativa de mensajes desconecta al cliente.** Un mensaje registrado con `onMessage(tipo, esquemaZod, ...)` que no cumple el esquema cierra la conexión con el código 4002 en lugar de responder un error (escenario S4; en el código de `RoomMessages.onData`: `client.leave(CloseCode.WITH_ERROR)`). Para las intenciones hay que validar a mano con `safeParse` y responder `Rejected` ([[DEC-004]]).
- **Los mensajes difundidos durante una caída se pierden.** Colyseus no los guarda: la resincronización por índice (`lastIndex` → instantánea + eventos) es obligatoria y los avisos terminales (fin de partida) se reenvían al reconectar. Sin ese reenvío, A se quedó esperando un fin de partida que ya se había difundido (fallo reproducido y corregido).
- **El código de cierre 4000 equivale a una salida consentida**: no dispara `onDrop` ni la reconexión. Para simular una caída hay que usar `leave(false)`.
- **El esquema de estado cambió en `@colyseus/schema` 5**: los campos se declaran con constructores `t.string()`, `t.map(...)`; la sintaxis anterior (`"string"`) aborta el arranque (`schema(): field 'status' must be a t.* builder`). En 0.17/0.18 existen los ganchos `onDrop` / `onReconnect`, separados de `onLeave`.
- **Mucho movimiento de versiones**: `@colyseus/core` publicó 28 parches de 0.18 entre mayo y noviembre de 2026 (0.18.20 → 0.18.28 en tres semanas). El metapaquete `colyseus` arrastra Vite, Redis y otras dependencias opcionales; basta con `@colyseus/core` + `@colyseus/ws-transport`.
- El estado sincronizado (Schema) se usó solo como proyección mínima (estado, tiempo, unidad activa, conectados) y los clientes no lo necesitan para jugar: confirma [[DEC-009]].

### 2.2 Nakama 3.42 — 11/11 comprobaciones OK (con fricción)

Versiones: imagen `heroiclabs/nakama:3.42.0` (254 MB) + `postgres:16-alpine` (412 MB), cliente `@heroiclabs/nakama-js` 2.8.0, empaquetado con `esbuild` 0.28.2.

| Medida | Valor |
|---|---|
| ¿Ejecuta `rules-core` + `ai` sin cambios en goja? | **sí**, compilado a ES2020 (no hizo falta bajar a ES5) |
| Determinismo: registro del servidor (goja) = `simulate()` en Node | sí (209 eventos, mismo hash) |
| Partida completa N1 con `tickRate` 5 / 20 | 20,8-27,2 s / 6,8-7,2 s (Colyseus: 2,2 s) |
| 25 partidas simultáneas con `tickRate` 5 / 20 | 36,5-51,3 s / 15,9-33,0 s, todas coherentes (Colyseus: 2,7-11,5 s) |
| Tamaño del módulo | 850 KiB con Zod (completo) · 60,6 KiB sin Zod (`slim`) |
| Coste por partida (cada partida tiene su propia máquina virtual JS) | completo: ~10 MiB y 0,35-1,0 s de creación media (máx. 2,8 s) · `slim`: ~1 MiB y 7-10 ms |
| Memoria en reposo | Nakama 28-34 MiB (`slim`) a 177-197 MiB (completo, por el grupo de 16 máquinas virtuales precargadas) + PostgreSQL 30-120 MiB |
| Reconexión | sí: socket nuevo + `joinMatch` con el mismo usuario; `matchJoin` reenvía instantánea + eventos |
| Rechazos | `MENSAJE_INVALIDO`, `NO_ES_TU_UNIDAD`, `FUERA_DEL_CAMPO`, `ACCION_INVALIDA` |
| Chat de partida | sí (mensajes de partida) |

Dónde estuvo la fricción:

- **Los handlers deben ser funciones globales con nombre.** Nakama analiza `InitModule` y busca cada handler por nombre en el ámbito global. El bundle normal de esbuild (IIFE con clausura) hace que el servidor **no arranque**: `fatal ... GoError: failed to find InitModule function` (evidencia `01-bundle-naive-error.log`). Solución: `globalName` + un pie de funciones globales que delegan en el bundle (`build.ts`, modo `glue`).
- **Zod entra por la puerta de atrás.** `rules-core` importa `ATTRS` del índice de `@perfectday/content`, que reexporta los esquemas Zod: el módulo pasa de 60 KiB a 850 KiB y, como cada partida crea su máquina virtual, la memoria y la latencia de creación se multiplican por 10. Se resolvió en el spike con un alias de esbuild (`src/content-slim.ts`) sin tocar los paquetes.
- **Bucle por ticks.** Los mensajes se procesan una vez por tick: cada intención espera hasta 1/`tickRate` s. Es aceptable para un juego por turnos, pero alarga los E2E (×3 a ×12 frente a Colyseus) y obliga a elegir un `tickRate` (y a pagar CPU por cada tick de cada partida activa).
- La ventana de reconexión y la persistencia del registro se programan a mano (ticks y `nk.storageWrite`); los tipos del runtime (`nakama-runtime`) solo se distribuyen desde GitHub; las trazas de error apuntan a líneas del bundle (`index.js:1386`), no al TypeScript.

Conclusión técnica: la premisa de [[ESP-001]] y [[DEC-002]] («VM ES5 sin Node que dificulta compartir el núcleo») **está desactualizada**: goja ejecuta el núcleo de reglas tal cual. Lo que penaliza a Nakama no es la compartición, sino la operación (PostgreSQL obligatorio, Docker en los tests, ticks, pegamento de empaquetado).

## 3. Criterios (1 = peor, 5 = mejor)

| Criterio | Colyseus 0.18 | Nakama 3.42 | Hechos que lo justifican |
|---|:---:|:---:|---|
| Compartir `rules-core` sin duplicar | **5** | 4 | Colyseus importa el código fuente TS directamente (`tsx`, sin compilación, como fija [[DEC-022]]). Nakama lo ejecuta sin cambios y con el mismo hash, pero exige bundle + pegamento global + aislar Zod. |
| Reconexión | 4 | 4 | Colyseus: `allowReconnection` con ventana, token y reconexión automática del SDK; los mensajes perdidos se recuperan con nuestra resincronización. Nakama: vuelta por identidad de usuario (más natural tras recargar), pero la ventana se programa a mano. |
| Modelo autoritativo y cola serie | **5** | 4 | Ambos procesan una partida en serie. Colyseus reacciona a cada mensaje (~1 ms por intención); Nakama espera al tick (hasta 200 ms con `tickRate` 5). |
| Cuentas, OAuth Google+Discord ([[DEC-017]]), chat y lobby de serie | 3 | **5** | Nakama trae cuentas, Google nativo (el arranque avisa de configurar `google_auth.client_ids`), Discord vía autenticación `custom` y gancho, chat persistente, grupos, amigos, matchmaker, almacenamiento y consola. Colyseus trae `@colyseus/auth` 0.18.4 (OAuth con `grant`, incluye Google y Discord, + JWT), `LobbyRoom` y `QueueRoom`; sin cuentas ni chat persistentes (Drizzle + SQLite, como dice [[DEC-002]]). |
| Despliegue (Docker Compose, recursos) | **5** | 3 | Colyseus: un proceso Node (110-125 MB) que encaja en el `compose.yaml` actual con SQLite. Nakama: dos contenedores (254 MB + 412 MB de imágenes), PostgreSQL obligatorio y 6 parámetros con valores inseguros por defecto que hay que cambiar. |
| Testabilidad E2E (Playwright + clientes falsos) | **5** | 3 | Colyseus: el servidor arranca en un proceso hijo en < 1 s y 18 comprobaciones corren en ~15 s sin Docker. Nakama: clientes falsos viables, pero la CI necesita Docker + PostgreSQL (~10 s de arranque) y los ticks alargan las pruebas. |
| Madurez, licencia, coste | 4 | **5** | Ambos gratuitos y autoalojables (Colyseus MIT, ~7,6k estrellas; Nakama Apache-2.0, ~13,7k estrellas, 3.x estable desde hace años). Colyseus penaliza por cambios de API frecuentes (0.16 → 0.17 → 0.18 en un año, Schema 5 incompatible). |
| Curva para un desarrollador hobby | **4** | 2 | Colyseus: solo TypeScript y la herramienta ya montada. Nakama: configuración YAML, PostgreSQL, restricciones de goja, handlers globales, modelo por ticks y depuración sobre el bundle. |
| **Total (sobre 40)** | **35** | **30** | |

## 4. Recomendación

**Confirmar [[DEC-002]]: Colyseus como servidor de salas**, con estas condiciones (para registrar como DEC-029):

1. Versiones exactas: `@colyseus/core` 0.18.28, `@colyseus/ws-transport` 0.18.5, `@colyseus/schema` 5.0.48, `@colyseus/sdk` 0.18.10. No usar el metapaquete `colyseus`. Actualizar solo de forma deliberada y con los E2E de reconexión en verde.
2. Los eventos de dominio viajan por **mensajes** con índice global; el Schema, como mucho, es una proyección mínima ([[DEC-009]]).
3. Validación con `safeParse` en el handler y respuesta `Rejected`; nunca la validación nativa de Colyseus para mensajes de juego (desconecta).
4. Protocolo de resincronización propio (`lastIndex` → instantánea + eventos + reenvío de lo terminal), tanto tras la reconexión automática del SDK como tras recargar la pestaña.
5. Separar la lógica de partida (cola, asientos, registro, instantáneas, resincronización) de la clase `Room` para que cambiar de servidor no obligue a reescribirla.

Sustituir también la justificación de [[ESP-001]] sobre Nakama: no se descarta por el runtime ES5 (falso a fecha de hoy), sino por el coste operativo y la curva. El disparador de [[ESP-001]] §5 se mantiene: si cuentas, chat social y matchmaking por ranking pasan a ser obligatorios, Nakama vuelve a ser la opción y el spike demuestra que el núcleo correría dentro de él.

## 5. Riesgos

| Riesgo | Mitigación |
|---|---|
| Cambios de API de Colyseus entre versiones menores y muchos parches | Versiones exactas; capa de partida separada de `Room`; actualizar con la batería de reconexión |
| Mensajes perdidos durante una caída | Índice global de eventos, detección de huecos en el cliente y resincronización (probado) |
| La validación nativa desconecta y `maxMessagesPerSecond` también expulsa al cliente que envía demasiados mensajes | Validación manual; ajustar el límite para bots y tests |
| Partidas solo en memoria: un reinicio del proceso las pierde | Persistir intenciones, eventos e instantáneas en SQLite en T2.2 ([[DEC-009]]); el `devMode` de Colyseus no vale para producción |
| Zod llega a los consumidores de `rules-core` por el índice de `content` (afectaría al bundle del cliente y a un futuro Nakama) | Proponer en T2.1/T2.2 que `rules-core` importe `ATTRS` desde un submódulo sin Zod |
| Medido con Node 25 y no con el Node 24 que fija el proyecto | Repetir el E2E del servidor en la CI con Node 24 en T2.2 |
| Cuentas y OAuth sin resolver en Colyseus | T3.1: Fastify + OAuth (Arctic) como prevé [[ESP-001]], o evaluar `@colyseus/auth`; proveedor falso en test ([[DEC-017]]) |

## 6. Código reutilizable para T2.2

- `spikes/colyseus/src/MatchRoom.ts`: cola serie, asientos por bando, autorización por unidad, `seq` idempotente, `commit` (registro + instantáneas + difusión), resincronización, `onDrop` / `allowReconnection` / `onReconnect`.
- `spikes/colyseus/src/shared.ts`: `IntentSchema` e `IntentEnvelopeSchema` (Zod), base para `packages/protocol` en T2.1.
- `spikes/colyseus/src/FakePlayer.ts`: cliente falso que juega con la IA y reconstruye el estado por eventos; sirve para los tests de integración y como bot ([[DEC-003]]).
- `spikes/colyseus/src/run-e2e.ts`: escenarios S1-S4 (partida completa, ventana caducada, carga y validación nativa), base de los casos de test del servidor.

## 7. Evidencias

`tests/evidence/2026-11-16/T2.0-spike/`:

- `colyseus/`: `server.log` (con la memoria y los ms por intención de cada sala), `clients.log` (traza de ambos clientes, rechazos, caídas y reconexiones), `resultados.json` (18 comprobaciones + métricas).
- `nakama/`: `01-bundle-naive-error.log` (fallo de arranque del bundle sin pegamento), `02`/`03` (medición de creación de partidas y memoria con el bundle completo y sin Zod), `04-e2e-tick5/` y `05-e2e-tick20/` (traza y `resultados.json`, 11 comprobaciones cada uno), `06-docker-stats.txt`, `07-nakama-server.log`, `08-imagenes.txt`.
