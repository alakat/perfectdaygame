---
id: TC-303
type: test
title: "Cada preparación fija una instantánea de catálogo que se guarda y con la que se juega"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-integracion, hito-H4]
relations:
  traces_to: [HU-017, HU-027, REQ-023, REQ-033]
  depends_on: [DS-006]
  related: [DEC-036]
---

# TC-303 — Cada preparación fija una instantánea de catálogo que se guarda y con la que se juega

- **Tipo:** camino feliz y camino de error
- **Nivel:** integración (Vitest: apps/server/test/units.test.ts y apps/server/test/prep-snapshot.test.ts)
- **Trazabilidad:** [[HU-017]], [[HU-027]], [[REQ-023]], [[REQ-033]] · [[DEC-036]] · [[ESP-006]]
- **Datos de prueba:** Unidad publicada por Ana (DS-006); dos clientes falsos; semilla 11; PrepSession sin red con una instantánea que contiene la unidad. Data sets: [[DS-006]].
- **Pasos:** Crear sala, publicar otra unidad durante la preparación, jugar una partida en la que Bruno usa la unidad de Ana.
- **Resultado esperado (camino feliz):** `prep.catalogHash` = hash del catálogo vigente al crear la sala y fila en `catalog_snapshots`; la partida termina y su registro guarda ese hash; la unidad publicada se acepta en el ejército.
- **Resultado esperado (camino de error):** Una publicación durante la preparación no cambia la instantánea de la sala abierta (solo afecta a salas nuevas).
- **Evidencia:** `tests/evidence/<fecha>/TC-303/` (`http.log`, `ana.log`, `bruno.log`, `server.log`, `prep-session.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
