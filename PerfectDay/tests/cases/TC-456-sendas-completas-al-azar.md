---
id: TC-456
type: test
title: "200 sendas completas con acciones legales al azar"
status: obsoleto
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/runs.test.ts]
---

# TC-456 — 200 sendas completas con acciones legales al azar

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real; semillas 1 a 200 con las compañías alternadas; batallas con playBattle.
- **Pasos:** jugar cada senda eligiendo al azar entre las acciones legales (sin abandonar, con descansos).
- **Resultado esperado:** ninguna excepción; todas terminan en victoria o derrota; el reloj nunca retrocede.
- **Sustituido en R2** por [[TC-504]] (60 sendas de tres actos): el test se quitó de `runs.test.ts`.
- **Evidencia:** `tests/evidence/<fecha>/TC-456/resumen.json`, `tests/evidence/<fecha>/TC-456/muestras.json`.
