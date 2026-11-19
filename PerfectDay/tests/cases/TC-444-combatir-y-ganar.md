---
id: TC-444
type: test
title: "Rival, preparación, batalla y resolución en victoria"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/battle.test.ts]
---

# TC-444 — Rival, preparación, batalla y resolución en victoria

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** senda.json real; semillas 1 a 40; resultados de batalla reales (playBattle) y fabricados sobre la partida de battleSetup; copias de la configuración con minutosPorUT 1 y 5.
- **Pasos:** generar el rival de cada parada; preparar y jugar batallas; cortar una con maxEvents 50; resolver victorias.
- **Resultado esperado:** el rival pasa validateArmy con su presupuesto y el tope de rango (salvo el núcleo del jefe final); nombres y perfiles de la configuración; playBattle termina o se atasca sin lanzar; PV iniciales = RunUnit.pv; reloj, heridas, galones y provisiones calculados desde la configuración.
- **Evidencia:** `tests/evidence/<fecha>/TC-444/rivales.json`, `tests/evidence/<fecha>/TC-444/batalla.json`, `tests/evidence/<fecha>/TC-444/victoria-real.json`.
