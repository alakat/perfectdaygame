---
id: TC-664
type: test
title: "Al señalar una acción aparece el fantasma y, con preparación, su banda"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-664 — Al señalar una acción aparece el fantasma y, con preparación, su banda

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.1, tarea U1-03)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900; después, jugado con «Jugada de la IA» hasta que un Goliath tiene un enemigo al alcance del hacha.
- **Pasos:** señalar «Esperar»; retirar el ratón; jugar hasta el Goliath; señalar el hacha.
- **Resultado esperado:** con «Esperar» aparece un único fantasma de la unidad activa en +5 con borde discontinuo y sin banda; al retirar el ratón desaparece; con el hacha aparece además la banda fantasma, discontinua, de 8 UT (su preparación).
- **Evidencia:** `tests/evidence/<fecha>/TC-664/`: capturas numeradas por paso (`NN-<paso>.png`).
