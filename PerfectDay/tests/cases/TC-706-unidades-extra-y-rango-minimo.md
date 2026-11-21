---
id: TC-706
type: test
title: "Unidades extra y rango mínimo"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-jefes.test.ts]
  related: [DEC-072]
---

# TC-706 — Unidades extra y rango mínimo

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** configuraciones de prueba con unidadesExtra.elite a [1,1,1] y con rangoMin a [2,1,1]; semillas 1 a 1 000.
- **Pasos:** generateRival de todas las paradas de combate con la configuración base y con la de prueba.
- **Resultado esperado:** cada élite tiene exactamente una unidad más al final de su primer asalto, de su cantera, y el resto de su rival y todas las demás paradas son idénticos; con rangoMin 2 en el acto 1 ninguna unidad de núcleo o relleno del acto 1 sale a rango 1 (salvo la unidad del recargo).
- **Evidencia:** `tests/evidence/<fecha>/TC-706/` (unidades-extra.json)
