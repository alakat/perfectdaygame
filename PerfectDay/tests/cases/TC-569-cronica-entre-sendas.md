---
id: TC-569
type: test
title: "Crónica entre sendas: mejores puntuaciones, epitafios y desbloqueos acumulados"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [apps/client/test/senda.test.ts]
  related: [DEC-054]
---

# TC-569 — Crónica entre sendas: mejores puntuaciones, epitafios y desbloqueos acumulados

- **Tipo:** camino feliz (incluye lecturas dañadas)
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** contexto real del cliente (`sendaContext()`); sendas abandonadas con semillas 11 a 41, una con su primera unidad muerta, otra con la victoria sobre el jefe del primer acto anotada y otra marcada como victoria final; senda del día 2026-11-19; almacenamiento en memoria, nulo y uno que lanza.
- **Pasos:** registrar sendas con `registrarSenda`, repetir un registro, leer y guardar con `loadCronica` y `saveCronica`.
- **Resultado esperado:** cada senda se registra una vez; las mejores puntuaciones (de runScore) quedan de mayor a menor; los epitafios nombran a la unidad muerta; los desbloqueos son la unión de los de runUnlocks sin repetir y los nuevos de cada senda son los que faltaban; la mejor puntuación del día es la mayor; una crónica dañada, de otra versión o sin almacenamiento se lee vacía y no lanza.
- **Evidencia:** `tests/evidence/<fecha>/TC-569/`: `mejores.json`, `epitafios.json`, `desbloqueos.json`, `senda-del-dia.json`, `lecturas.json`.
