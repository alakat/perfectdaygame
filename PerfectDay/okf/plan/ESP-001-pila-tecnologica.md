---
id: ESP-001
type: especificacion
title: Pila tecnológica de la nueva versión
status: borrador
tags: [plan, tecnologia, multijugador]
relations:
  traces_to: [REQ-030, REQ-022, REQ-070, REQ-072, REQ-073, REQ-074]
  related: [DEC-002, DEC-003, DEC-009, ESP-002, ESP-003]
---

# ESP-001 — Pila tecnológica

## 1. Qué necesita el juego (condicionantes)

| Condicionante | Por qué pesa | Origen |
|---|---|---|
| Táctico por sucesos en rejilla 2D pequeña (10×10 a 20×20) | Ancho de banda mínimo; no hace falta predicción ni rollback; el reto es la **corrección**, no la latencia | [[ANA-002]] |
| Multijugador online obligatorio en la iteración 1, con servidor autoritativo | Reglas en el servidor; los clientes necesitan las mismas reglas para resaltados y previsualizaciones | [[REQ-030]], [[DEC-003]] |
| Creación de unidades obligatoria | Editor = formularios sobre un esquema + validación en servidor + previsualización | [[REQ-022]], [[DEC-005]] |
| Determinismo (semilla, repeticiones, simulación de balance) | El núcleo de reglas debe ser puro y ejecutable sin interfaz | [[DEC-008]], [[DEC-009]] |
| Evidencias de pruebas (capturas, informe HTML) | Automatizar E2E de dos jugadores con capturas | [[REQ-072]] |
| Una persona, hobby, baja prioridad | Minimizar piezas y operación; poder parar y retomar | FOCO |

## 2. Opciones evaluadas

Puntuación 1-10 (10 = mejor; en coste, 10 = más barato de operar). Puntuación propia contrastada con una segunda opinión independiente (ChatGPT): coinciden en el orden y en la recomendación.

| Criterio | A · TypeScript + Colyseus + Phaser/React | B · Godot 4.6 integral | C · Nakama + cliente | D · Unity + Netcode |
|---|---:|---:|---:|---:|
| Idoneidad táctico multijugador por turnos | 9 | 8 | 9 | 7 |
| Editor de unidades | 10 | 7 | 8 | 6 |
| Reglas compartidas cliente/servidor | 10 | 10 | 7 | 8 |
| Testabilidad con evidencias (Playwright) | 10 | 7 | 7 | 6 |
| Coste de operación y despliegue | 8 | 6 | 7 | 5 |
| Curva para Miki | 9 | 10 | 7 | 5 |
| Madurez / riesgo de abandono | 7 | 8 | 9 | 7 |
| Aprendizaje (regla 80/20) | 9 | 7 | 9 | 6 |
| **Media** | **9,0** | **7,9** | **7,9** | **6,3** |

- **B (Godot)**: la mejor curva (Miki tiene otro juego Godot con miles de tests) y la mejor opción si el juego crece en arte y animación. Pero el editor de unidades y los menús se construyen peor que en web, el backend de cuentas y persistencia es una segunda plataforma, y el E2E multijugador con capturas es más laborioso.
- **C (Nakama)**: trae cuentas, chat, matchmaking y partidas autoritativas. Su runtime TypeScript (goja) no tiene módulos de Node. **Corrección tras el spike ([[ESP-005]]):** sí ejecuta rules-core empaquetado a ES2020, incluso con Zod; lo que pesa en su contra es el coste de operación (PostgreSQL obligatorio, ticks, funciones globales de enlace).
- **D (Unity)**: no aporta ventaja proporcional a su peso.

## 3. Recomendación: opción A

```mermaid
graph TB
  subgraph Navegador
    UI[React: lobby, ejército, editor de unidades, chat]
    BOARD[Phaser 4: tablero, animaciones, resaltados]
    CSDK[colyseus.js]
  end
  subgraph "Monorepo (pnpm workspaces)"
    RULES[packages/rules-core<br/>núcleo de reglas puro + RNG con semilla]
    CONTENT[packages/content<br/>esquema de contenido Zod + catálogo + migración]
    PROTO[packages/protocol<br/>intenciones / eventos / errores Zod]
  end
  subgraph Servidor Node
    ROOMS[Colyseus: salas, lobby, reconexión]
    API[HTTP: cuentas, catálogo, unidades de jugador]
    AI[Bot IA: cliente que envía intenciones]
    DB[(SQLite + Drizzle<br/>→ PostgreSQL)]
  end
  UI --> CSDK
  BOARD --> CSDK
  CSDK <-->|WebSocket| ROOMS
  UI -->|HTTP| API
  ROOMS --> RULES
  BOARD --> RULES
  UI --> CONTENT
  API --> CONTENT
  ROOMS --> PROTO
  CSDK --> PROTO
  AI --> ROOMS
  ROOMS --> DB
  API --> DB
```

| Capa | Elección | Motivo |
|---|---|---|
| Lenguaje | TypeScript estricto en todo el monorepo | Un solo lenguaje para reglas, servidor, cliente, IA, simulador y tests |
| Monorepo | pnpm workspaces (+ Turborepo si hace falta caché) | Paquetes compartidos sin publicar |
| Núcleo de reglas | TS puro sin dependencias de runtime | Determinista, ejecutable en servidor, cliente y simulaciones |
| Esquemas | Zod (+ exportación a JSON Schema) | Validación en tiempo de ejecución + tipos; el editor genera formularios desde el esquema |
| Servidor de salas | Colyseus (0.16/0.18; fijar versión en el spike) | Salas, matchmaking simple, reconexión, presencia; maduro y usado en producción |
| API | Fastify (en el mismo proceso Node) + OAuth Google/Discord (librería estándar, p. ej. Arctic) | Login ([[DEC-017]]), catálogo compartido, CRUD de unidades del jugador |
| Persistencia | SQLite + Drizzle; PostgreSQL al pasar a multiinstancia | Cero operación para el MVP; Drizzle permite cambiar de motor |
| Cliente tablero | Phaser 4 (estable desde abril de 2026) tras un adaptador de render | Escenas, cámara, input, tweens; aislable si hubiera que cambiar a PixiJS |
| Cliente interfaz | React + Vite | Formularios del editor, lobby, chat |
| Mapas | Tiled (JSON) | Editor externo gratuito, multicapa ([[DEC-010]]) |
| Tests | Vitest (unitarios, determinismo, protocolo) + Playwright (E2E dos jugadores con capturas) | Encaja con la regla de evidencias |
| Calidad | ESLint + Prettier + tsc estricto; GitHub Actions | CI en cada push |
| Despliegue | Docker Compose (servidor + estáticos + base de datos), host pequeño | Un comando; healthcheck |

## 4. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Colyseus no cubre cuentas, chat persistente ni moderación | Identidad delegada en OAuth (Google/Discord, [[DEC-017]]) con proveedor falso en test; chat de sala; spike Colyseus frente a Nakama de 1-2 días antes de fijar el servidor (tarea T2.0 de [[ESP-003]]) |
| Confundir el estado sincronizado (Schema) con el historial | Tres capas: intención → núcleo de reglas → eventos → estado. Se persisten intenciones, eventos, semilla e instantáneas; el Schema es solo proyección ([[DEC-009]]) |
| Evolución de protocolo y catálogo | `protocolVersion` y `contentVersion` + hash del ejército; pruebas de compatibilidad |
| Phaser 4 recién estable | Adaptador de render; vertical slice temprano; plan B: PixiJS |
| Unidades compartidas desequilibradas ([[DEC-016]]) | Coste mínimo point-buy calculado en servidor y calibrado con `apps/sim`; versiones inmutables; balance por simulación masiva en iteración 2 |
| Sobrealcance (proyecto hobby) | Vertical slice primero ([[DEC-012]]); hitos con criterio de "hecho" probado |

## 5. Cuándo reconsiderar (disparadores para sustituir [[DEC-002]])

- El arte y la animación pasan a ser el eje del juego → valorar cliente Godot 4 (con un SDK de Colyseus o un protocolo propio) manteniendo el servidor TS.
- Cuentas, chat social y matchmaking por ranking se vuelven obligatorios → Nakama como backend de plataforma, con el núcleo de reglas en un servicio Node aparte.
