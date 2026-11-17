---
id: TC-307
type: test
title: "Un paquete solo referencia el catálogo base y sus propios borradores"
status: vigente
tags: [test, f4, happy-path, error-path, nivel-unitario, hito-H4]
relations:
  traces_to: [HU-016, HU-017, REQ-022, REQ-023]
  depends_on: [DS-007]
  related: [DEC-037]
---

# TC-307 — Un paquete solo referencia el catálogo base y sus propios borradores

- **Tipo:** camino feliz y camino de error
- **Nivel:** unitario (Vitest: packages/content/src/pointBuy.test.ts)
- **Trazabilidad:** [[HU-016]], [[HU-017]], [[REQ-022]], [[REQ-023]] · [[DEC-037]] · [[ESP-006]]
- **Datos de prueba:** `unit-bundle-referencia-ajena.json`, `unit-bundle-hechicera.json` y variantes del válido (borrador repetido, apoyo como acción). Data sets: [[DS-007]].
- **Pasos:** `validateUnitBundle` de cada paquete.
- **Resultado esperado (camino feliz):** La hechicera, con dos hechizos y un apoyo nuevos, es válida y conserva sus `castUt`.
- **Resultado esperado (camino de error):** Arma de otro jugador → `REFERENCIA_INEXISTENTE`; hechizo como contraataque y apoyo como acción → `TIPO_REFERENCIA`; borrador sin usar → `BORRADOR_SIN_USO`; id repetido → `ID_DUPLICADO`.
- **Evidencia:** `tests/evidence/<fecha>/TC-307/` (`referencia-ajena.json`, `hechicera.json`); además `vitest.log` al ejecutar `tests/run_tests.py`.
- **Estado:** implementado en F4 (carril S, 2026-11-17).
