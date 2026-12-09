---
id: TC-1106
type: test
title: "La crónica viaja comprimida en el enlace y vuelve igual"
status: vigente
tags: [test, happy-path, nivel-unitario, ola4, senda, cronica, p-12]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola4-cronica-web.test.ts, apps/client/src/game/senda/cronicaWeb.ts]
  related: [DEC-111]
---

# TC-1106 — La crónica viaja comprimida en el enlace y vuelve igual

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** P-12.
- **Datos de prueba:** Crónicas de `runSenda` (semillas 1-12); la más larga.
- **Pasos:** `codificarCronica` → `decodificarCronica`; `enlaceCronica` con un origen.
- **Resultado esperado:** Fragmento `v1.` + base64url; la crónica decodificada es igual a la original; el enlace de la senda más larga mide menos de 4 KB (unos 1,2-1,4 KB).
- **Evidencia:** `tests/evidence/<fecha>/TC-1106/longitud-enlace.json`.
