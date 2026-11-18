---
id: TC-352
type: test
title: "Con la zona de peligro encendida se juega igual"
status: vigente
tags: [test, error-path, nivel-e2e, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola1-tablero.spec.ts]
  related: [DEC-042]
---

# TC-352 — Con la zona de peligro encendida se juega igual

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `anim=0`, `ia=40`.
- **Pasos:** seleccionar «Mover»; encender la zona con «P»; hacer clic en una casilla de peligro que no es destino; mover a un destino; terminar la activación y esperar el turno.
- **Resultado esperado:** los resaltados de movimiento no cambian al encender la zona; el clic fuera de lo resaltado no envía intención; el movimiento se envía; tras el turno de la IA la zona sigue encendida y recalculada.
- **Evidencia:** `tests/evidence/<fecha>/TC-352/` (capturas).
