---
id: TC-659
type: test
title: "Modelo de la línea de tiempo: orden de la pila, UT relativas y posición"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [apps/client/test/combate.test.ts]
  related: [DEC-077]
---

# TC-659 — Modelo de la línea de tiempo: orden de la pila, UT relativas y posición

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.1, tarea U1-02 y U1-03)
- **Datos de prueba:** partida hot-seat con la semilla 7 jugada entera por la IA (`chooseIntent` + `step`); estados construidos a partir de ella con un suceso añadido (activación desplazada, activación a +31, ataque preparado con un arma con preparación).
- **Pasos:** recorrer todos los estados de la partida y construir el modelo; colocar el grupo inicial con fichas de ancho fijo; forzar un grupo que no cabe y una activación más allá de +30; añadir un ataque preparado empezado antes de «ahora»; pedir el fantasma de «Esperar» y el de un arma con preparación.
- **Resultado esperado:** en cada estado el orden numerado es el de la pila del núcleo (1 = quien actúa ahora), cada ficha está en su UT relativa y en el carril de su bando, ninguna pisa a otra ni queda a la izquierda de su marca y cada ataque preparado tiene su banda; las fichas de una misma UT van lado a lado dentro de un grupo y la siguiente se desplaza; el grupo que no cabe y lo que cae más allá de +30 van a «más tarde»; la banda va del inicio de la preparación (impacto menos preparación) al impacto y nace en el borde si empezó antes; el fantasma coincide con `timelineFromCost` y su banda con la preparación del arma.
- **Evidencia:** `tests/evidence/<fecha>/TC-659/`: ficheros JSON del caso.
