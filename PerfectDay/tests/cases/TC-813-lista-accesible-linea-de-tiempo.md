---
id: TC-813
type: test
title: "La línea de tiempo expone una lista ordenada accesible que coincide con el modelo y se recorre en orden de actuación"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-099, REQ-091, ESP-012]
  implemented_by: [apps/client/test/combate.test.ts]
  related: [DEC-077]
---

# TC-813 — La línea de tiempo expone una lista ordenada accesible que coincide con el modelo y se recorre en orden de actuación

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest, marcado de `Timeline` renderizado en el servidor)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-099]], [[REQ-091]] (carril U, ESP-012 §7.2, tarea U3-01; ESP-011 §7)
- **Datos de prueba:** hot-seat con la semilla 7 jugado por la IA de principio a fin; el estado inicial con el aviso `{ B1: "Lleva Sentencia" }`; el estado inicial con las activaciones del bando A movidas a +29 y una del bando B a +30.
- **Pasos:** en cada estado de la partida, calcular el modelo (`timelineModel`) y su lista accesible (`listaAccesibleTL`) y compararlos con la lista `<ol>` del marcado; comprobar las frases con aviso y de rival; comprobar la lista cuando el grupo de arriba pasa a «más tarde» y una ficha posterior de abajo queda en el eje.
- **Resultado esperado:** la lista tiene una entrada por ficha del modelo (la activación en curso y la pila del núcleo), numeradas de 1 a n en orden de actuación; el nombre accesible de cada entrada es la frase del modelo («Orden 1: … actúa ahora (UT n)», «…, activación en UT n, dentro de N UT (+N)», «…, ataque preparado, impacta en UT n sobre …»); cada entrada tiene una sola parada de tabulador; las unidades del otro bando llevan «rival» y la marcada, «; aviso: Lleva Sentencia»; las fichas de «más tarde» se intercalan por su orden, antes de la ficha posterior del eje; con la partida terminada la lista está vacía.
- **Evidencia:** `tests/evidence/<fecha>/TC-813/`: `lista-accesible-partida.json` y `frases-y-mas-tarde.json`.
