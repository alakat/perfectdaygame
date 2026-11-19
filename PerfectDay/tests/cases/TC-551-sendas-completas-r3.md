---
id: TC-551
type: test
title: "Sendas completas con enseñanzas y con ascensión 5"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/runs-r3.test.ts]
---

# TC-551 — Sendas completas con enseñanzas y con ascensión 5

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** senda.json real; 60 sendas (semillas 1 a 60, las tres compañías iniciales alternadas) con acciones legales al azar que eligen una enseñanza la mitad de las veces que la tienen a mano; 20 sendas (semillas 1 a 20, las seis compañías alternadas) con ascensión 5 y todos los desbloqueos; batallas con `playBattle`.
- **Pasos:** jugar cada senda hasta el final validando con `validateRunCatalog` el catálogo de cada batalla que no es el base.
- **Resultado esperado:** ninguna excepción; todas terminan en victoria o derrota; la misma semilla con las mismas acciones da el mismo estado; alguna senda aprende enseñanzas; todo catálogo derivado valida; `timeout` de 300 segundos.
- **Evidencia:** `tests/evidence/<fecha>/TC-551/sendas-con-ensenanzas.json` y `sendas-ascension-5.json`.
