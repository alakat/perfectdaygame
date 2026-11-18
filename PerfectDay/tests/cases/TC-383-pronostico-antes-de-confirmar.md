---
id: TC-383
type: test
title: "El pronóstico aparece al señalar un objetivo y no envía nada"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-pronostico.spec.ts]
  related: [DEC-048]
---

# TC-383 — El pronóstico aparece al señalar un objetivo y no envía nada

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`, `ejercito=soldier,lancer`; se avanza con «Jugada de la IA» hasta tener un enemigo al alcance de la espada.
- **Pasos:** elegir «Espada»; señalar el objetivo con el ratón; leer el panel; hacer clic en el objetivo.
- **Resultado esperado:** el panel `pronostico` muestra acierto, daño esperado dentro del rango, PV restantes menores que los actuales, veredicto de muerte y contraataque coherente con su atributo; la frase y la fila `pila-fantasma` dan la misma UT que la barra de coste; el clic envía una intención y el pronóstico desaparece.
- **Evidencia:** `tests/evidence/<fecha>/TC-383/` (capturas).
