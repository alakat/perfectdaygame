---
id: TC-1030
type: test
title: "El pronóstico recorta el daño a la vida que le queda al objetivo (unitario)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola31, flecos]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test/ola31-flecos.test.ts, apps/client/src/game/prevision.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-079, DEC-095, DEC-098]
---

# TC-1030 — Pronóstico recortado a la vida restante

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; fleco (a) de la ola 3.1.
- **Datos de prueba:** previsiones fabricadas: 135 sobre 60 PV (v2), 90–960 sobre 400 PV y 60–90 sobre 50 PV (v1), y casos sin recorte y cura.
- **Pasos:** `textoImporte`, `textoResultado` y `cifraRecortada`.
- **Resultado esperado:** «Quita 60 PV (de 135)» · «Lo derriba» y cifra 60; «Quita entre 90 y 400 PV (golpe de 90–960; lo normal: 165–300)»; «Quita 50 PV (de 60–90)»; sin pasarse de la vida o en una cura, el texto de antes.
- **Evidencia:** `tests/evidence/<fecha>/TC-1030/v2.json`.
