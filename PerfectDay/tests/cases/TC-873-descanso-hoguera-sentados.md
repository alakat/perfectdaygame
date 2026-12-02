---
id: TC-873
type: test
title: "Descanso y campamento: hoguera, tiendas y la compañía sentada"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-arte, descanso]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-arte-p.spec.ts]
  related: [DEC-089, DEC-090, DEC-087, DEC-086]
---

# TC-873 — Descanso y campamento: hoguera, tiendas y la compañía sentada

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (dirección «Cartucho isométrico» con los assets aprobados: [[DEC-089]], [[DEC-090]])
- **Datos de prueba:** Senda nueva (3 unidades) para el descanso del mapa; compañía llena (6) en un campamento con provisiones de sobra.
- **Pasos:** Abrir «Descansar» desde el mapa; abrir el campamento con la compañía llena.
- **Resultado esperado:** El cielo es `escena-campamento`; en el claro, `objeto-hoguera` y dos `objeto-tienda`; cada unidad de la compañía aparece sentada (pose «sentado») alrededor del fuego, mirando hacia él; con 6 unidades, 6 sentadas.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-873/` (descanso.png, campamento-compania-llena.png).
