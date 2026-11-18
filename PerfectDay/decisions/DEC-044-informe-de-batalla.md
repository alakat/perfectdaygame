---
id: DEC-044
type: decision
title: "Informe de batalla derivado del registro de eventos"
status: vigente
tags: [decision, cliente, informe-de-batalla, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/src/game/battleReport.ts, apps/client/src/ui/BattleReportTable.tsx, apps/client/src/ui/EndScreen.tsx, apps/client/src/ui/MatchScreen.tsx, apps/client/src/net/GameConnection.ts, apps/client/src/net/LocalConnection.ts]
  related: [DEC-009, DEC-030, DEC-043]
---

# DEC-044 — Informe de batalla derivado del registro de eventos

```text
ID:            DEC-044
Fecha:         2026-11-18
Nivel:         media
Título:        Informe de batalla derivado del registro de eventos
Decisión:      (1) La pantalla de fin de partida muestra, en TODOS los modos, un informe de
               batalla: por unidad, daño infligido, daño recibido, bajas, curación y
               fallos, y la unidad más valiosa (MVP) de cada bando. Lo calcula una función
               pura (battleReport) a partir del registro de eventos de dominio y del estado
               final; no hay estado nuevo en el núcleo ni mensajes nuevos de protocolo.
               (2) Atribución: el daño de golpes, contraataques y hechizos es de quien lo
               hace; el daño de un estado alterado se atribuye a la última unidad que
               golpeó a la víctima antes de aplicarse el estado (el evento StateApplied no
               lleva autor); la baja es de quien hizo el último daño. Fallo = golpe con 0
               PV de daño, hechizo fallado o hechizo de daño sin daño.
               (3) Unidad más valiosa = mayor valor, con valor = daño infligido + curación
               + 100 por baja; empate: más bajas y, después, orden de despliegue. Si nadie
               del bando aportó nada, no hay MVP.
               (4) GameConnection gana un método opcional eventLog() (registro completo; lo
               implementa LocalConnection). Si la conexión no lo tiene se usa history() (en
               línea: eventos desde el último estado completo), de modo que tras una
               reconexión el informe solo cubre lo visto desde entonces.
Razón:         Da cierre y tema de conversación a cada partida con datos que ya existen
               (DEC-009: los eventos son autosuficientes), sin tocar reglas ni servidor.
               Derivarlo en el cliente lo hace disponible a la vez en práctica, hot-seat,
               reto y en línea.
               Descartado: acumular estadísticas en MatchState (cambiaría el estado y los
               hashes de repetición); añadir el autor a StateApplied (cambio de formato de
               eventos y de registros guardados; la heurística del último golpe basta para
               el informe); reutilizar history() en LocalConnection (cambiaría el registro
               de combate inicial de las partidas locales).
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 1, carril B)
               Código: apps/client/src/game/battleReport.ts,
               apps/client/src/ui/BattleReportTable.tsx, EndScreen.tsx, MatchScreen.tsx,
               apps/client/src/net/GameConnection.ts, LocalConnection.ts
               Tests: TC-363, TC-369, TC-365
Relacionadas:  [[DEC-009]], [[DEC-030]], [[DEC-043]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
