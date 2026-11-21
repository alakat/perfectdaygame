---
id: TC-440
type: test
title: "Crear una senda: compañía, atributos, provisiones, reloj y marchas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/create.test.ts]
---

# TC-440 — Crear una senda: compañía, atributos, provisiones, reloj y marchas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** catálogo, mapas y senda.json reales; semillas 5, 7, 42, 43 y 99; las tres compañías; senda del día 2026-11-19.
- **Pasos:** crear sendas con la misma entrada y con otra semilla; recorrer sus paradas y marchas; comparar los atributos con rollRankAttrs sobre el catálogo de la compañía (VIT transformada por `compania.supervivencia`, companyVit; DEC-083) y la subsemilla («atributos», key); calcular provisiones y reloj inicial.
- **Resultado esperado:** mismo stableHash con la misma entrada; paradas de batalla en las etapas del acto salvo los campamentos de las reglas 2 (última etapa) y 6 (etapa 2: mercado o campamento antes de la cuarta etapa) y jefe al final; una marcha por parada (actos[0].etapas + 1), todas de reloj.marchas (en tramos); provisiones = provisionesBase − coste; reloj y última acampada en el tramo 0 (con 10 tramos por franja fijados en el test, clockParts da día 1, alba, tramo 1); con dia, manda dia.
- **Evidencia:** `tests/evidence/<fecha>/TC-440/paradas.json`, `tests/evidence/<fecha>/TC-440/companias.json`.
