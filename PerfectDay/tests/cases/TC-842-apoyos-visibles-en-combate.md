---
id: TC-842
type: test
title: "Una unidad con apoyo lo muestra en el tablero y en su panel; en un golpe, las que apoyan laten con halo y línea"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, HU-062, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084]
---

# TC-842 — Una unidad con apoyo lo muestra en el tablero y en su panel; en un golpe, las que apoyan laten con halo y línea

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-061]], [[HU-062]] (ajustes de Miki tras jugar La Senda v2, comentario 8 (cambio 8); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Abrir hot-seat (las unidades empiezan juntas), leer las insignias y el panel de la activa; jugar con «Jugada de la IA» hasta un golpe con apoyo y pintar su efecto.
- **Resultado esperado:** Hay unidades con insignia de apoyo; el panel de la activa dice «Con apoyo» con tantos apoyos como insignias; en el golpe, quien apoya es del bando del apoyado y el efecto cambia el lienzo (captura).
- **Evidencia:** `tests/evidence/<fecha>/TC-842/` (capturas numeradas por paso (`NN-<paso>.png`)).
