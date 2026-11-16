---
id: TC-027
type: test
title: "Cliente F3: API de cuentas, conexiones de lobby y preparación, servidor falso y lógica de partida (unitarios)"
status: vigente
tags: [test, f3, unitario, happy-path, error-path]
relations:
  traces_to: [HU-024, HU-025, HU-026, HU-027, HU-028, HU-029, HU-034, HU-035, HU-037, REQ-031, REQ-032, REQ-033, REQ-034, REQ-037, REQ-038, REQ-062, REQ-063, REQ-064]
---

# TC-027 — Cliente F3: API de cuentas, conexiones de lobby y preparación, servidor falso y lógica de partida (unitarios)

- **Tipo:** camino feliz y error
- **Nivel:** Unitario (Vitest, proyecto `client`)
- **Data set:** Catálogo migrado y los 3 mapas del MVP de `packages/content/data/maps`; `fetch` simulado con respuestas válidas, 401, 404 y fuera de contrato; sala Colyseus simulada (`RoomLike` en memoria) que registra los sobres enviados e inyecta `prep`, `chat`, `rejected`, `welcome` y `events`; servidor falso (`FakeOnline`) con reloj virtual, rival simulado a 100 ms y plazo por fase de 10 s (2 s en el caso de tiempo límite); ejército de 98 puntos (arquero capitán, mago sargento, arquero sargento, mago).
- **Pasos:** `pnpm test` (fichero `apps/client/test/f3.test.ts`).
- **Resultado esperado:** `HttpAccountApi` valida cada respuesta con su esquema (`FUERA_DE_PROTOCOLO` si no cumple, `null` en 401, error con `status` 404 en un servidor de F2) y no envía un alias inválido; `ColyseusPrepConnection` envía `{v, matchId, seq, type, payload}` con `seq` creciente compartido con las intenciones, ignora un `PrepState` fuera de esquema, atribuye los rechazos por `seq` y, al llegar los eventos de partida, entrega la conexión de partida sobre la misma sala; `ColyseusLobbyConnection` valida `LobbyState`, envía el chat en sobre y traduce los errores de entrada (`CODIGO_INVALIDO`, `YA_EN_PARTIDA`, `SALA_LLENA`). Con el servidor falso: fases LOBBY→…→EN_PARTIDA→TERMINADA; rechazo, cancelación, tiempo límite y rechazo del rival vuelven al lobby; `FASE_INCORRECTA` fuera de fase; coste = round(base × multiplicador) y 98 puntos con un capitán; errores de presupuesto, héroes, clase, mínimo, máximo y unidad desconocida; despliegue solo en zona propia con la casilla culpable; chat de partida separado del de lobby, límite de longitud y de ráfaga. Barra de coste: previsto = coste aplicado (`ActivationEnded.turnTime`). Ficha: ATQ efectivo con apoyo, veneno con 20 UT, daño 121 entero, unidad muerta sin datos. Registro: tiradas, impacto, crítico/roce, contraataque y secuencias en orden.
- **Ejecución:** `pnpm test` (resultados en `tests/results/unit.json`; evidencias en `tests/evidence/<fecha>/TC-152/`, `TC-153/`, `TC-154/`, `TC-168/`, `TC-170/`, `TC-174/`, `TC-175/`).
