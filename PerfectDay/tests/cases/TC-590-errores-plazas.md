---
id: TC-590
type: test
title: "Errores de compra de plaza y de despliegue"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-051, ESP-012]
  implemented_by: [packages/senda/test/v2-plazas.test.ts]
  related: [DEC-069]
---

# TC-590 — Errores de compra de plaza y de despliegue

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-051]]
- **Datos de prueba:** Senda lineal con cuatro unidades; mercado sin provisiones o con el máximo de plazas.
- **Pasos:** comprarPlaza en el mapa, sin provisiones y con el máximo; desplegar de más, ninguna y una bloqueada; deploySlots con Filas rotas en el mínimo y con plazas de más en el máximo.
- **Resultado esperado:** FASE_INCORRECTA, PROVISIONES_INSUFICIENTES y PLAZAS_MAXIMAS; sin artículo plaza ni pendiente.plaza con el máximo; DESPLIEGUE_EXCEDIDO, DESPLIEGUE_VACIO y UNIDAD_BLOQUEADA; nunca menos de plazasMin ni más de plazasMax.
- **Evidencia:** `tests/evidence/<fecha>/TC-590/` (errores-compra.json)
