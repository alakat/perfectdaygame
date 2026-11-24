---
id: TC-845
type: test
title: "Quién está apoyado y quién apoya en un golpe"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, HU-062, ESP-011]
  implemented_by: [apps/client/test/senda2-ajustes.test.ts]
  related: [DEC-084]
---

# TC-845 — Quién está apoyado y quién apoya en un golpe

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-061]], [[HU-062]] (ajustes de Miki tras jugar La Senda v2, comentario 8 (cambio 8); [[DEC-084]])
- **Datos de prueba:** catálogo base y `senda.json` reales; partida de hot-seat semilla 7 cuando hace falta un estado.
- **Pasos:** Calcular con `unidadesApoyadas`, `apoyosRecibidos` y `apoyosDelGolpe` en la partida de hot-seat semilla 7.
- **Resultado esperado:** Hay unidades apoyadas por aliados de su bando (nunca por sí mismas); en un golpe desde una casilla apoyada apoyan exactamente los apoyos ofensivos que la cubren; una unidad caída no recibe apoyos.
- **Evidencia:** `tests/evidence/<fecha>/TC-845/` (JSON con los valores comprobados).
