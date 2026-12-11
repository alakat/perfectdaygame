---
id: TC-963
type: test
title: "Entrenar en el campamento: experiencia final de cada mini y «¡Ascenso a rango 2!»"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, p-04]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/run.ts, packages/senda/src/core.ts, apps/client/src/game/senda/botin.ts, apps/client/src/ui/senda/Paradas.tsx, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-066, DEC-079]
---

# TC-963 — Entrenar en el campamento: experiencia final de cada mini y «¡Ascenso a rango 2!»

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora P-04 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda en un campamento con 100 provisiones y la primera unidad a `umbral − experiencia de entrenar` de Experiencia.
- **Pasos:** pulsar «Elegir unidad…» en Entrenar; leer cada botón; elegir la primera unidad.
- **Resultado esperado:** cada botón enseña «acumulada + ganada → total/umbral» con los valores de `previewExperience`; la primera, «30 + 10 → 40/40 · ¡Ascenso a rango 2!»; al elegirla la senda pasa a la fase de ascenso a rango 2 y el parte lo repite.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-963/` y copia en `okf/arte/exp-arte/o1s-TC-963-*.png`.
