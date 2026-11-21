---
id: TC-707
type: test
title: "Asalto extra y guardia del jefe final"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-jefes.test.ts]
  related: [DEC-072]
---

# TC-707 — Asalto extra y guardia del jefe final

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** configuraciones de prueba con jefeFinal.asaltosExtra 1 y con rangoGuardiaExtra 1; semillas 1 a 50.
- **Pasos:** generateRival del jefe final con cada configuración.
- **Resultado esperado:** con asaltosExtra 1, tres asaltos (los dos primeros iguales, el tercero «Última guardia») y el mismo presupuesto; con rangoGuardiaExtra 1 solo las unidades de núcleo marcadas guardia suben un rango, el resto del núcleo no cambia y ninguna llega a rangoHeroe (el relleno no se compara: depende del presupuesto que queda tras el núcleo).
- **Evidencia:** `tests/evidence/<fecha>/TC-707/` (guardia.json)
