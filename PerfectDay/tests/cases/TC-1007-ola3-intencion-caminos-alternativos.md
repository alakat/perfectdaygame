---
id: TC-1007
type: test
title: "Intención enemiga: cambia al moverse el jugador; sin objetivo alcanzable espera o se acerca; sin activación no hay"
status: vigente
tags: [test, camino-alternativo, error, nivel-unitario, exp-ola3, intencion-enemiga, d-5]
relations:
  traces_to: [ESP-011]
  implemented_by: [packages/ai/test/intencion.test.ts, packages/ai/src/intencion.ts]
  related: [DEC-045, DEC-095]
---

# TC-1007 — Intención enemiga: cambia al moverse el jugador; sin objetivo alcanzable espera o se acerca; sin activación no hay

- **Tipo:** alternativo y error
- **Nivel:** unitario (Vitest, proyecto ai)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** partida v2 en el mapa original: soldado de A en (5,5), soldado de B en (5,3) y curandero de B en (2,1); variantes fabricadas (A lejos, B caído, sin activación en la pila, sin enemigos vivos, aliado herido junto al curandero).
- **Pasos:** pedir `planIntent` para B en cada variante y `planIntents` sin IA en ningún bando.
- **Resultado esperado:** con A a dos casillas: se acerca y golpea a A con la previsión del núcleo; con A en (9,9): «acercarse» sin objetivo; caído, inexistente, partida terminada o sin activación pendiente: null; sin IA: lista vacía; sin enemigos: «esperar»; el curandero prudente con un aliado herido: «cura» con la previsión de cura; planificar no cambia el estado.
- **Evidencia:** `tests/evidence/<fecha>/TC-1007/` (`alternativos.json`, `espera-y-cura.json`).
