---
id: TC-543
type: test
title: "Enseñanzas de luz en el catálogo derivado"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [packages/senda/test/light-teach.test.ts]
  related: [DEC-057, DEC-059]
---

# TC-543 — Enseñanzas de luz en el catálogo derivado

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda.json real de un acto (todas las enseñanzas de luz de `ensenanzas.deLuz`), con la regla de la noche neutralizada para leer solo los números de cada enseñanza; La Guardia, semilla 4, primera batalla con `pendiente.luz` cambiada a día, crepúsculo y noche.
- **Pasos:** dar a u1 cada enseñanza de luz y construir `runCatalog` con las tres luces; preparar la batalla con «Hoja del alba» en las tres luces; comparar el hash del catálogo base antes y después.
- **Resultado esperado:** las enseñanzas de luz tienen ids distintos y su base existe en el catálogo; cada enseñanza lleva los números de su tabla (ESP-008 §7.4) aplicados sobre su base y, sin entrada para una luz, los de la base; el derivado valida; `battleSetup().catalog` lleva la fuerza de «Hoja del alba» de `pendiente.luz` y la variante de u1 la usa; el catálogo base no cambia.
- **Evidencia:** `tests/evidence/<fecha>/TC-543/numeros-por-luz.json` y `hoja-del-alba.json`.
