---
id: TC-676
type: test
title: "Entrada inválida del catálogo de rivales"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-rivales-catalogo.test.ts]
  related: [DEC-067]
---

# TC-676 — Entrada inválida del catálogo de rivales

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[REQ-078]]
- **Datos de prueba:** copias de la configuración (withConfig) con un atributo por encima del límite, un arma inexistente o un coste declarado menor que el de point-buy.
- **Pasos:** createRun con cada configuración.
- **Resultado esperado:** CONFIG_INVALIDA en los tres casos.
- **Evidencia:** `tests/evidence/<fecha>/TC-676/` (atributo-invalido.json, arma-inexistente.json, coste-insuficiente.json)
