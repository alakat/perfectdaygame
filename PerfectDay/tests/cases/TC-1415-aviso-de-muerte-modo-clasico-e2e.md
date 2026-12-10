---
id: TC-1415
type: test
title: "Aviso en el despliegue de que una malherida con las cicatrices llenas muere si cae (E2E)"
status: vigente
tags: [test, happy-path, error, nivel-e2e, ola6]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO, ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola6-hallazgos.spec.ts, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-080]
---

# TC-1415 — Aviso en el despliegue de que una malherida con las cicatrices llenas muere si cae (E2E)

- **Tipo:** camino feliz y alternativos
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 6 de [[PEND-EXP-CARTUCHO]] (hallazgos de combate de [[ANALISIS-FEEDBACK-DANO]]).
- **Datos de prueba:** senda clásica: u1 a 1 PV con las cicatrices llenas y u2 a 1 PV sin cicatrices; senda con muerte permanente.
- **Pasos:** abrir el despliegue; señalar u1 y u2; abrir el despliegue de la senda con muerte permanente.
- **Resultado esperado:** calavera en la tarjeta de u1 y aviso junto a «Empezar la batalla»; la ventana de u1 dice que muere y la de u2 que se lleva una cicatriz; con muerte permanente, sin calavera ni aviso de riesgo.
- **Evidencia:** `tests/evidence/<fecha>/OLA6/TC-1415/`; copia `okf/arte/exp-arte/o6-TC-1415-*.png`.
