---
id: TC-766
type: test
title: "Un aviso con un id que no es de ninguna unidad viva se ignora; sin `avisos` nada cambia"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [apps/client/test/combate.test.ts]
  related: [DEC-077]
---

# TC-766 — Un aviso con un id que no es de ninguna unidad viva se ignora; sin `avisos` nada cambia

- **Tipo:** camino alternativo (error)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.2, tarea U2-01)
- **Datos de prueba:** estado inicial del hot-seat con la semilla 7; avisos con un id inexistente (`Z9`), con una unidad caída y con un texto vacío.
- **Pasos:** calcular los avisos visibles; renderizar la línea de tiempo y el tablero sin `avisos`, con `{}` y con esos avisos inválidos.
- **Resultado esperado:** no queda ningún aviso visible; el marcado de la línea de tiempo y del tablero es idéntico al de sin `avisos` y no contiene ninguna insignia; un aviso válido junto a los inválidos solo pinta el válido.
- **Evidencia:** `tests/evidence/<fecha>/TC-766/`: ficheros JSON y HTML del caso.
