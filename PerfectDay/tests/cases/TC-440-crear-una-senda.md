---
id: TC-440
type: test
title: "Crear una senda: compañía, atributos, provisiones, reloj y marchas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [packages/senda/test/create.test.ts]
---

# TC-440 — Crear una senda: compañía, atributos, provisiones, reloj y marchas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** catálogo, mapas y senda.json reales; semillas 5, 7, 42, 43 y 99; las tres compañías; senda del día 2026-11-19.
- **Pasos:** crear sendas con la misma entrada y con otra semilla; recorrer sus paradas y marchas; comparar los atributos con rollRankAttrs y la subsemilla («atributos», key); calcular provisiones y reloj inicial.
- **Resultado esperado:** mismo stableHash con la misma entrada; paradas a1e1p0…a1e4p0 de batalla y a1e5p0 de jefe; 5 marchas, todas de reloj.marchas; provisiones = provisionesBase − coste; reloj al día 1 a las 06:00; con dia, manda dia.
- **Evidencia:** `tests/evidence/<fecha>/TC-440/paradas.json`, `tests/evidence/<fecha>/TC-440/companias.json`.
