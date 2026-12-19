---
id: TC-639
type: test
title: "Fixtures de los E2E de La Senda v2: cada guardado lo acepta parseRun"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-076, ESP-012]
  implemented_by: [apps/client/test/senda.test.ts]
  related: [DEC-065, DEC-080, DEC-137]
---

# TC-639 — Fixtures de los E2E de La Senda v2: cada guardado lo acepta parseRun

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** sin historia; requisito [[REQ-076]]
- **Datos de prueba:** las fixtures de `tests/e2e/senda-fixtures.ts` (semilla 20261119) y el contexto real del cliente.
- **Pasos:** construir cada guardado (nueva, enModo, enTramo, enFranja, deNoche, conPlazas, conMuerta, plazoVencido, enVigilia, victoriaSegura, derrotaSegura, enBotin, enParada, conJefeDelPrimerActo) y serializarlo; leer la crónica completa; construir una batalla terminada.
- **Resultado esperado:** `parseRun` acepta cada guardado y devuelve el mismo estado (`version: 2`); los modos, la compañía por defecto, el tramo pedido, la muerta y la crónica completa son los esperados; el registro de la batalla terminada es de su parada y su semilla.
- **Evidencia:** `tests/evidence/<fecha>/TC-639/`: `fixtures.json`.
- **Cambio (DEC-137):** se retiraron los ayudantes `plazoVencido` y `enVigilia`; los guardados son de la versión 3.
