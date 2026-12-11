---
id: TC-1108
type: test
title: "Textos de la web de la crónica generados de la crónica"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, cronica, p-12]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola4-cronica-web.test.ts, apps/client/src/game/senda/cronicaTextos.ts]
  related: [DEC-111]
---

# TC-1108 — Textos de la web de la crónica generados de la crónica

- **Tipo:** camino feliz y su error (unidad que falta)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** P-12; vocabulario único (nombres, no códigos).
- **Datos de prueba:** Crónica de la semilla 11 (codicioso) y una batalla perdida preparada.
- **Pasos:** `tituloCronica`, `subtituloCronica`, `cabeceraParada`, `textoHecho`, `iconoHecho`, `textoErrorCronica`.
- **Resultado esperado:** Frases sin claves de unidad ni ids; una derrota nombra al rival; cada error tiene título y texto amables; una unidad desconocida es «alguien».
- **Evidencia:** Salida de Vitest en `tests/results/unit.json`.
