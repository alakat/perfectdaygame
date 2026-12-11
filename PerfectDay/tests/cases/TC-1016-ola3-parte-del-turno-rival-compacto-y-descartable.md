---
id: TC-1016
type: test
title: "Parte del turno rival compacto y descartable"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-e2e, exp-ola3, parte-del-turno-rival, a-01]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola3-feedback-combate.spec.ts, apps/client/src/ui/combate/ParteTurnoRival.tsx, apps/client/src/game/parteRival.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-084, DEC-092]
---

# TC-1016 — Parte del turno rival compacto y descartable

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** la escena de TC-1014 con animaciones (`anim=1`); el turno rival esperado se simula con el núcleo y la IA del rival.
- **Pasos:** terminar la activación; leer el parte; estrechar la ventana; cerrarlo con «×»; repetir hasta otro parte y cerrarlo con Escape; repetir y actuar (Esperar).
- **Resultado esperado:** al volver tu turno aparece el parte con tantas acciones como el turno simulado, una línea «golpea a <Asesino>» por cada rival que le golpeó y los PV perdidos exactos; mide menos de 200 px de alto, queda bajo la cabecera y a la izquierda de la iniciativa; se cierra con «×», con Escape y al actuar; cuando entre dos activaciones propias no actúa ningún rival, no hay parte.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA3/TC-1016/` y copia en `okf/arte/exp-arte/o3-TC-1016-*.png`.
