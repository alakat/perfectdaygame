---
id: TC-836
type: test
title: "Con seis unidades y reliquias la cabecera sigue compacta"
status: vigente
tags: [test, error-path, nivel-e2e, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-065, HU-066, ESP-011]
  implemented_by: [tests/e2e/senda2-ajustes.spec.ts]
  related: [DEC-084, DEC-137]
---

# TC-836 — Con seis unidades y reliquias la cabecera sigue compacta

- **Tipo:** camino de error o alternativo
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-065]], [[HU-066]] (ajustes de Miki tras jugar La Senda v2, comentario 4 (cambio 4); [[DEC-084]])
- **Datos de prueba:** semilla de E2E `20261119` (compañía `guardia`, muerte permanente) inyectada con `serializeRun`; hot-seat semilla 7; `anim=0&ia=0`; 1440 × 900 salvo que se diga otra cosa.
- **Pasos:** Inyectar una senda con el plazo vencido, en vigilia, con la compañía llena y tres reliquias.
- **Resultado esperado:** La cabecera mide como mucho tres líneas finas (128 px; antes unos 250) y no desborda; el plazo vencido sale como aviso con su texto en el tooltip; la vigilia se ve; cada reliquia enseña su glifo con nombre y efecto en el tooltip; hay una ficha por unidad.
- **Evidencia:** `tests/evidence/<fecha>/TC-836/` (capturas numeradas por paso (`NN-<paso>.png`)).
- **Cambio (DEC-137):** se retiraron el plazo vencido y la vigilia de los datos y de lo esperado.
