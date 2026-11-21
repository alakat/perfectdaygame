---
id: TC-550
type: test
title: "Catálogo derivado y guardado con enseñanzas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/runs-r3.test.ts]
  related: [DEC-057]
---

# TC-550 — Catálogo derivado y guardado con enseñanzas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real; La Guardia, semilla 8, en su primera batalla, con u1 enseñada con un arma de luz y un apoyo de luz y u2 con un hechizo del catálogo; la misma senda sin enseñanzas.
- **Pasos:** `serializeRun` y `parseRun`; `battleSetup` con las tres luces y validación de su catálogo; `runCatalog` dos veces con cada luz y una vez sin enseñanzas.
- **Resultado esperado:** la ida y vuelta no pierde nada y `RunUnit.unitId` sigue siendo el id base; el catálogo de la batalla tras cargar es el mismo; `battleSetup().catalog` valida y usa la variante de las unidades enseñadas; el mismo `run` y la misma luz dan el mismo `stableHash` y luces distintas, catálogos distintos; sin enseñanzas, de día y en el crepúsculo es el catálogo de rivales (`rivalCatalog`: catálogo base + `rivales.catalogo`), el mismo objeto, con todas las unidades de ambos.
- **Evidencia:** `tests/evidence/<fecha>/TC-550/catalogos.json` y `hashes-por-luz.json`.
