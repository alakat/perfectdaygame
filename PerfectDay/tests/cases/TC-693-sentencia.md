---
id: TC-693
type: test
title: "Sentencia: reparto, tope, aviso y variante de unidad"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-sentencia.test.ts]
  related: [DEC-068]
---

# TC-693 — Sentencia: reparto, tope, aviso y variante de unidad

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real (rivales.sentencia con sus valores de R2); semillas 1 a 2 000; una senda en fase de batalla (semilla 3) con un hechicero portador en el primer puesto.
- **Pasos:** generateRival de todas las paradas de combate; battleSetup de la batalla con la portadora.
- **Resultado esperado:** nunca más portadoras que maxPorBatalla (o maxJefeFinal en el jefe final); élites y jefes solo desde actoMinElite, batallas solo desde actoMinBatalla y en plantillasBatalla; las portadoras tienen AM para lanzarla; el jefe final la lleva siempre que alguna unidad pueda; avisos empieza por sentencia si y solo si hay portadora; en la batalla la portadora usa la variante con el hechizo y las demás no lo llevan.
- **Evidencia:** `tests/evidence/<fecha>/TC-693/` (reparto.json, variante.json)
