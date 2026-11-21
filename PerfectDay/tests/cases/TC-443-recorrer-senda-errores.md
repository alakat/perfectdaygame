---
id: TC-443
type: test
title: "Errores al recorrer la senda: parada no conectada, fase incorrecta, senda terminada y despliegue inválido"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-042, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/path.test.ts]
---

# TC-443 — Errores al recorrer la senda: parada no conectada, fase incorrecta, senda terminada y despliegue inválido

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-042]]
- **Datos de prueba:** senda.json real, semilla 4; acciones mal formadas; senda con una plaza menos que unidades para el despliegue excedido.
- **Pasos:** pedir una parada no elegible, acciones de otra fase, despliegues no válidos y acciones tras abandonar.
- **Resultado esperado:** PARADA_NO_CONECTADA, FASE_INCORRECTA, DESPLIEGUE_VACIO (ninguna unidad), DESPLIEGUE_INVALIDO (repetidas o desconocidas), DESPLIEGUE_EXCEDIDO (más que pendiente.maximo), NO_DISPONIBLE (casillas, R2) y SENDA_TERMINADA; ninguna acción lanza.
- **Evidencia:** `tests/evidence/<fecha>/TC-443/codigos.json`.
