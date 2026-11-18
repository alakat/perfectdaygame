---
id: TC-430
type: test
title: "Lógica pura del movimiento en borrador"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola2-borrador.test.ts]
  related: [DEC-053]
---

# TC-430 — Lógica pura del movimiento en borrador

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida hot-seat con semilla 7 (LocalConnection con planificador manual), avanzada con «Esperar» hasta una unidad que pueda moverse; almacenamiento en memoria y uno que lanza SecurityError.
- **Pasos:** proyectar el primer Move con draftMove; proyectar una intención Wait, un segundo Move y un destino imposible; comprobar unshownEvents; leer y escribir la preferencia; consultar draftAllowed por modo.
- **Resultado esperado:** el Move va a «borrador» con la unidad en el destino y moved=true sin tocar el estado real; Wait y el segundo Move van «directo»; el destino imposible da «rechazo»; los eventos ya mostrados se omiten; la preferencia vale true por defecto, se guarda como "0" y sin almacenamiento no falla; en línea y tutorial no se ofrece.
- **Evidencia:** `tests/evidence/<fecha>/TC-430/proyeccion.json`.
