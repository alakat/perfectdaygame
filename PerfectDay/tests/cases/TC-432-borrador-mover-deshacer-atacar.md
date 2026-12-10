---
id: TC-432
type: test
title: "Mover en borrador, ver el alcance desde el destino, deshacer, volver a mover y atacar"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-053, DEC-121]
---

# TC-432 — Mover en borrador, ver el alcance desde el destino, deshacer, volver a mover y atacar

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `ia=40`, `anim=0.2`; se prueban destinos (borrador + deshacer) hasta uno desde el que un arma tenga objetivo. Ola 5: cada destino se comprueba sobre el lienzo justo antes de pulsarlo (la cámara sigue a la unidad en borrador y no vuelve al deshacer; una casilla vista al principio podía acabar bajo el menú de acciones y el clic iba a un botón).
- **Pasos:** elegir «Mover» y una casilla; comprobar posición, registro y que no se ha confirmado nada; elegir el arma y leer su alcance; «Deshacer»; volver a mover al mismo destino; atacar al objetivo.
- **Resultado esperado:** el borrador muestra la unidad en el destino con `data-borrador=true` y la línea «se mueve a» sin confirmar nada; el alcance del arma se calcula desde el destino; «Deshacer» devuelve la unidad al origen y quita la línea; al atacar se confirman exactamente 2 intenciones (Move y Attack) y el registro muestra el ataque.
- **Evidencia:** `tests/evidence/<fecha>/TC-432/` (capturas).
