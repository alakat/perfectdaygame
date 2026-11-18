---
id: TC-385
type: test
title: "Pronóstico de un hechizo"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-pronostico.spec.ts]
  related: [DEC-048]
---

# TC-385 — Pronóstico de un hechizo

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`, `ejercito=mage`.
- **Pasos:** elegir «Proyectil mágico»; señalar una casilla del alcance sin unidades; sacar el ratón del tablero.
- **Resultado esperado:** sin casilla señalada se pide señalar una; al señalarla el pronóstico es de tipo hechizo, con fallo del hechizo 0,100, 0 afectadas, sin contraataque y con la frase de la línea de tiempo y la fila fantasma; fuera del alcance desaparece.
- **Evidencia:** `tests/evidence/<fecha>/TC-385/` (capturas).
