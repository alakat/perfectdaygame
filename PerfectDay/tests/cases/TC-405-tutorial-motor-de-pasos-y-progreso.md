---
id: TC-405
type: test
title: "Tutorial: motor de pasos sobre el motor real y progreso guardado"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-aprender.test.ts]
  related: [DEC-052]
---

# TC-405 — Tutorial: motor de pasos sobre el motor real y progreso guardado

- **Tipo:** camino feliz y alternativos (otra acción, URL inválida, sin almacenamiento, dato corrupto)
- **Nivel:** unitario (Vitest, LocalConnection con la IA en planificador manual)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** lecciones 1 y 2 (datos de `game/tutorial.ts`: Soldado contra Goliath con atributos fijos, semillas 101 y 202).
- **Pasos:** jugar la lección 1 enviando intenciones (movimiento rechazado, mover, atacar); en otra partida terminar sin mover; jugar la lección 2 (esperar, mover, terminar, recuperar el mando); leer lecciones de la URL; guardar y leer el progreso con almacenamiento normal, nulo, que lanza y corrupto.
- **Resultado esperado:** empieza el jugador con los ejércitos de la lección; un movimiento rechazado o terminar sin mover no avanzan; mover, atacar y terminar completan la lección 1; en la lección 2 esperar gasta menos UT que mover y cada paso avanza solo con su condición; `leccion=99`, `abc` u otros valores son «desconocida»; el progreso es idempotente y nunca lanza.
- **Evidencia:** `tests/evidence/<fecha>/TC-405/` (JSON de eventos y tiempos).
