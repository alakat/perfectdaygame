---
id: TC-814
type: test
title: "Escribiendo en el chat de una partida en línea, ningún atajo actúa; al salir del campo vuelven"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077, DEC-042]
---

# TC-814 — Escribiendo en el chat de una partida en línea, ningún atajo actúa; al salir del campo vuelven

- **Tipo:** camino alternativo (error)
- **Nivel:** E2E (Playwright, servidor falso `?falso=1`)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-099]] (carril U, ESP-012 §7.2, tarea U3-01; ESP-011 §7)
- **Datos de prueba:** servidor falso con rival IA (`?falso=1&retardo=300&ia=40&anim=0&semilla=7`), alias «Ana», ejército de 98 puntos, mapa `map.colinas_14x10`, despliegue automático; 1440 × 900.
- **Pasos:** llegar a la partida en línea; escribir «hfpz 123456» en el chat de la partida, pulsar una flecha e Intro; quitar el foco del campo y pulsar P y H.
- **Resultado esperado:** el texto se escribe entero en el campo; mientras se escribe no se abre la leyenda ni la ficha, no se enciende la zona de peligro, no aparece el cursor de casilla, no se elige ninguna acción ni se envía ninguna intención; Intro envía el mensaje al chat («Ana: hfpz 123456») y el foco sigue en el campo; fuera del campo, P enciende la zona de peligro y H abre la leyenda.
- **Evidencia:** `tests/evidence/<fecha>/TC-814/`: capturas numeradas por paso (`NN-<paso>.png`).
