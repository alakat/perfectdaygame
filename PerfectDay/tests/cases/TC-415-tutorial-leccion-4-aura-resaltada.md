---
id: TC-415
type: test
title: "Tutorial: lección 4 en el navegador, aura resaltada y ataque con apoyo"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-052]
---

# TC-415 — Tutorial: lección 4 en el navegador, aura resaltada y ataque con apoyo

- **Tipo:** happy path
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 4 por URL (semilla 404).
- **Pasos:** comprobar el marco de guía (aura del Soldado); mover el Lancero a [5,2]; elegir «Lanza», señalar el Goliath (pronóstico) y atacar.
- **Resultado esperado:** el tablero marca el aura ([5,2], [6,1], [4,1], [5,0]) en `data-guia-celdas`; tras mover marca el Goliath ([6,2]); el pronóstico señala esa casilla; el ataque completa la lección, el marco desaparece y el progreso guarda la lección 4.
- **Evidencia:** `tests/evidence/<fecha>/TC-415/` (capturas).
