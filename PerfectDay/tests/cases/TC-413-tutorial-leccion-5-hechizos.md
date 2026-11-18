---
id: TC-413
type: test
title: "Tutorial: lección 5 «Hechizos» (proyectil, cura y PM)"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-aprender.test.ts]
  related: [DEC-052]
---

# TC-413 — Tutorial: lección 5 «Hechizos» (proyectil, cura y PM)

- **Tipo:** happy path (con alternativo: hechizo fuera de alcance rechazado)
- **Nivel:** unitario (Vitest, LocalConnection)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 5 (semilla 505): Mago A en [2,2] (AM 2 = 200 PM, INI 3), Curandero A en [2,3] (100 PM), Goliath B en [5,2].
- **Pasos:** lanzar el proyectil a [9,9] (rechazado); lanzarlo al Goliath; con el Curandero, curar al Mago en [2,2]; esperar a que el Mago vuelva a actuar.
- **Resultado esperado:** el lanzamiento rechazado no avanza; el proyectil (lanzado o fallido) cumple el paso 1 y deja al Mago con 100 PM; la cura cumple el paso 2 y deja al Curandero con 0 PM; la vuelta del Mago completa la lección; hay exactamente dos hechizos con coste 100 PM.
- **Evidencia:** `tests/evidence/<fecha>/TC-413/leccion-5-hechizos.json`.
