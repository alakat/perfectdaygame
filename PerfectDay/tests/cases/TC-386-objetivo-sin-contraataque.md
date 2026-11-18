---
id: TC-386
type: test
title: "El objetivo de un arco a distancia no contraataca"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, pronostico]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-pronostico.spec.ts]
  related: [DEC-048]
---

# TC-386 — El objetivo de un arco a distancia no contraataca

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`, `ejercito=archer`; se avanza con «Jugada de la IA» hasta tener un enemigo al alcance del arco.
- **Pasos:** elegir «Arco» y señalar el objetivo.
- **Resultado esperado:** el pronóstico indica «No contraataca» y el veredicto de muerte («Muere seguro», «Puede morir», «Sobrevive») es coherente con la probabilidad y los PV restantes.
- **Evidencia:** `tests/evidence/<fecha>/TC-386/` (capturas).
