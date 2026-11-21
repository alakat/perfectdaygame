---
id: TC-492
type: test
title: "Aflicciones"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-048, ESP-009]
  implemented_by: [packages/senda/test/afflictions.test.ts]
---

# TC-492 — Aflicciones

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-048]]
- **Datos de prueba:** configuraciones de prueba con aflicciones de atributo (con y sin luz), pvInicial y sinExperiencia; compañía con una unidad afligida en la reserva.
- **Pasos:** calcular atributos; jugar batallas con resultados fabricados; elegir Experiencia en el botín.
- **Resultado esperado:** cada kind de EfectoAfliccion actúa; la Fiebre reduce los PV iniciales y la pérdida se conserva; el Desánimo bloquea la experiencia de batalla y de botín; restantes baja en cada victoria aunque la unidad no se despliegue y a 0 se quita.
- **Evidencia:** `tests/evidence/<fecha>/TC-492/aflicciones.json`.
