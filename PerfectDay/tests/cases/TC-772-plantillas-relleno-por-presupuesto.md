---
id: TC-772
type: test
title: "Plantillas con núcleo mínimo y relleno por presupuesto"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-079, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-supervivencia.test.ts]
  related: [DEC-083, DEC-068]
---

# TC-772 — Plantillas con núcleo mínimo y relleno por presupuesto

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]], [[REQ-079]]
- **Datos de prueba:** senda.json; configuraciones de prueba con presupuesto 4 y 200 (sin escalado, `unidadesMin` 1, `unidadesMax` 8 y `maxPorClase` 4); semillas 1 a 150 y tres relojes de llegada.
- **Pasos:** revisar núcleo y cantera de cada asalto de cada plantilla; generar el rival de todas las paradas de combate con los dos presupuestos.
- **Resultado esperado:** todo asalto tiene un núcleo de 3 unidades como mucho y una cantera no vacía; con más presupuesto, cada plantilla trae de media más unidades en su primer asalto (el tamaño no lo fija el núcleo).
- **Evidencia:** `tests/evidence/<fecha>/TC-772/` (plantillas.json, tamano-por-presupuesto.json)
