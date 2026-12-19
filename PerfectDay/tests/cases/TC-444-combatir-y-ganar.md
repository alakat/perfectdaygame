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
- **Datos de prueba:** senda.json real; semillas 1 a 40; resultados de batalla reales (playBattle) y fabricados sobre la partida de battleSetup (participan todas las desplegadas).
- **Pasos:** generar el rival de cada parada; preparar y jugar batallas; cortar una a mitad de sus eventos con maxEvents; resolver victorias y los ascensos.
- **Resultado esperado:** el rival sale de una plantilla del tipo de la parada (nombre, perfil, asaltos y presupuesto de la plantilla con el escalado por día), con su núcleo entero, el relleno de su cantera dentro del presupuesto del asalto, de maxPorClase, del suelo y del tope de rango sin héroe y de unidadesMin/unidadesMax, y un héroe como mucho (las unidades del mínimo, de `rivales.unidadDeRelleno`, van aparte); playBattle termina o se atasca sin lanzar; PV iniciales = RunUnit.pv; tramos del reloj (`battleStretches`), heridas, experiencia de las participantes y provisiones calculados desde la configuración; tras resolver los ascensos, fase botín.
- **Evidencia:** `tests/evidence/<fecha>/TC-444/rivales.json`, `tests/evidence/<fecha>/TC-444/batalla.json`, `tests/evidence/<fecha>/TC-444/victoria-real.json`.
- **Cambio (DEC-137):** se retiró la parte de plazo, recargo y vigilia; el resto del caso sigue vigente.
