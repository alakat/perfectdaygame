---
id: TC-839
type: test
title: "[alternativo] Apoyos desconocidos, multiplicadores y zonas no contiguas"
status: vigente
tags: [test, error-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-062, ESP-011]
  implemented_by: [apps/client/test/senda2-ajustes.test.ts]
  related: [DEC-084]
---

# TC-839 — [alternativo] Apoyos desconocidos, multiplicadores y zonas no contiguas

- **Tipo:** camino de error o alternativo
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-062]] (ajustes de Miki tras jugar La Senda v2, comentario 6 (cambio 6); [[DEC-084]])
- **Datos de prueba:** catálogo base y `senda.json` reales; partida de hot-seat semilla 7 cuando hace falta un estado.
- **Pasos:** Explicar un id inexistente y un apoyo defensivo de prueba con un multiplicador, un modificador negativo y zona cuadrada de radio 2.
- **Resultado esperado:** El id inexistente da null; el de prueba dice «×1,5 DEF, −1 RES», «defensivo», «cuando les atacan» y «a 2 casillas o menos».
- **Evidencia:** `tests/evidence/<fecha>/TC-839/` (JSON con los valores comprobados).
