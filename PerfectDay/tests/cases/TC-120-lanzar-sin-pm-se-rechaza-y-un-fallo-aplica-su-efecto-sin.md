---
id: TC-120
type: test
title: "Lanzar sin PM se rechaza y un fallo aplica su efecto sin bloquear"
status: vigente
tags: [test, hu, error-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-010, REQ-010]
---

# TC-120 — Lanzar sin PM se rechaza y un fallo aplica su efecto sin bloquear

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest: packages/rules-core/test/spells-victory.test.ts)
- **Historia de usuario:** [[HU-010]] — Lanzar un hechizo
- **Requisitos:** [[REQ-010]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Mago con 50 PM; otro con PM suficientes y tirada de fallo 0.05 < 0.1; hechizo con `castUt` 0, 30 y 31.
- **Pasos:** Decidir Cast en cada caso y avanzar la pila; validar el hechizo con `SpellSchema`.
- **Resultado esperado:** Rechazo PM_INSUFICIENTES sin cambios; SpellFailed con su efecto de fallo y la pila sigue; `castUt` fuera de 1..30 no pasa el esquema.
- **Evidencia:** `tests/evidence/<fecha>/TC-120/vitest.log`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
