---
id: TC-417
type: test
title: "Tutorial: lección 5 en el navegador y pantalla de tutorial completado"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-417 — Tutorial: lección 5 en el navegador y pantalla de tutorial completado

- **Tipo:** happy path
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 5 por URL (semilla 505).
- **Pasos:** con el Mago, elegir «Proyectil mágico», señalar el Goliath y lanzarlo; con el Curandero, elegir «Cura» y curar al Mago; esperar a que el Mago vuelva; pulsar «Puzles tácticos».
- **Resultado esperado:** el pronóstico del hechizo muestra probabilidad de fallo 0,100; el marco señala el Goliath y luego al Mago; la lección se completa sin lección siguiente y aparece «Tutorial completado» con enlaces a Puzles tácticos y Reto diario; el enlace de puzles abre la lista de puzles.
- **Evidencia:** `tests/evidence/<fecha>/TC-417/` (capturas).
