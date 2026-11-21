---
id: TC-490
type: test
title: "Reliquias"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-044, ESP-009]
  implemented_by: [packages/senda/test/relics.test.ts]
---

# TC-490 — Reliquias

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-044]]
- **Datos de prueba:** senda.json real (invariantes) y configuraciones de prueba con una reliquia por kind de EfectoReliquia de v1 y por kind de FiltroUnidad (los kinds de v2 utPorTramo, tramosBatalla, plazas, provisionesBatallaFactor y ultimoAliento los prueban sus casos de ESP-012 §7.1); pvRetorno en modo clásico; marchas con entrada y marchaMin fijadas en el test.
- **Pasos:** aplicar cada efecto en atributos, batallas, descansos, mercado y marchas; ascender con una reliquia de rangoMax 1.
- **Resultado esperado:** hay reliquias, pactos y maldiciones con ids únicos, las de pvRetorno con soloModo clásico y las de ultimoAliento con soloModo permanente; cada efecto y cada filtro actúa como dice ESP-009 §3.1; marcha = ceil((entrada + tramos) × factor) y respeta marchaMin; experienciaMasValiosa sustituye a experiencia.masValiosa; con dos pvRetorno vale el menor; al perder un filtro los PV se recortan.
- **Evidencia:** `tests/evidence/<fecha>/TC-490/reliquias.json`.
