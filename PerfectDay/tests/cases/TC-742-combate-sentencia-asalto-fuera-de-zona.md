---
id: TC-742
type: test
title: "La rival con Sentencia lleva su insignia y la cabecera dice el asalto y que despliega fuera de su zona"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [tests/e2e/v2-senda-combate.spec.ts]
  related: [DEC-077, DEC-068]
---

# TC-742 — La rival con Sentencia lleva su insignia y la cabecera dice el asalto y que despliega fuera de su zona

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-052]]
- **Datos de prueba:** `enRelevo()` desplegado (segundo asalto de una parada de dos), con la primera rival marcada con Sentencia, el asalto en los flancos y el aviso `fueraDeZona`; y el mismo relevo sin marcar.
- **Pasos:** entrar en la batalla del segundo asalto; leer la cabecera y pasar por la insignia; repetir con el relevo sin marcar.
- **Resultado esperado:** la cabecera dice «Asalto 2 de 2» y «Despliega fuera de su zona»; hay una sola insignia, sobre B1, y su ayuda dice «Lleva Sentencia»; sin marcar no hay insignia ni aviso de zona y sí el asalto.
- **Evidencia:** `tests/evidence/<fecha>/TC-742/`: `NN-insignia-y-cabecera.png`, `NN-sin-avisos.png`.
