---
id: TC-509
type: test
title: "Entrenar exige elegir unidad y «Seguir de largo» no gasta"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-045, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-paradas.spec.ts]
  related: [DEC-054]
---

# TC-509 — Entrenar exige elegir unidad y «Seguir de largo» no gasta

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-045]]
- **Datos de prueba:** senda ante una parada de campamento. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** pulsar «Entrenar» sin elegir unidad; elegir u1; reinyectar y pulsar «Seguir de largo».
- **Resultado esperado:** «Entrenar» solo abre la elección y la senda no cambia; con u1 sube su Experiencia y se cobran los tramos y las provisiones de entrenar; «Seguir de largo» vuelve al mapa con el mismo reloj y las mismas provisiones.
- **Evidencia:** `tests/evidence/<fecha>/TC-509/`: `01-entrenar-pide-unidad.png`, `02-tras-entrenar.png`, `03-seguir-de-largo-sin-gastar.png`.
