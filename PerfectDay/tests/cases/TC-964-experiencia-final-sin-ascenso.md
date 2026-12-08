---
id: TC-964
type: test
title: "Experiencia final sin ascenso (cuánto falta) y en una opción de encuentro"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, p-04]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/run.ts, apps/client/src/game/senda/botin.ts, apps/client/src/ui/senda/Paradas.tsx]
  related: [DEC-066, DEC-079]
---

# TC-964 — Experiencia final sin ascenso (cuánto falta) y en una opción de encuentro

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora P-04 de la ola 1 de feedback al jugador.
- **Datos de prueba:** campamento con la primera unidad a 5 de Experiencia; encrucijada «Entrenamiento al alba» con 100 provisiones.
- **Pasos:** en el campamento, abrir Entrenar, leer y elegir la unidad; en el encuentro, pulsar «Elegir unidad…» en la opción de pago.
- **Resultado esperado:** el botón dice «5 + 10 → 15/40 · no asciende todavía (faltan 25)», la unidad no cambia de rango y la senda vuelve al mapa; en el encuentro, cada mini enseña «0 + 10 → 10/40 · …».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-964/` y copia en `okf/arte/exp-arte/o1s-TC-964-*.png`.
