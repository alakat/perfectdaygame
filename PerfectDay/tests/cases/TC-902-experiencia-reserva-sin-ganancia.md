---
id: TC-902
type: test
title: "[alternativo] La reserva no gana Experiencia: motivo visible, su progreso y sin +N"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, senda, exp-cartucho, victoria, experiencia]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-experiencia.spec.ts, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-066, DEC-069, DEC-079]
---

# TC-902 — [alternativo] La reserva no gana Experiencia: motivo visible, su progreso y sin +N

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]] §5.8; [[DEC-066]] (solo gana quien participa).
- **Datos de prueba:** Compañía llena (`companiaLlena`, 6 unidades) con 3 plazas de despliegue: 3 en batalla y 3 en reserva; victoria ya jugada (`batallaTerminada`).
- **Pasos:** Retomar la batalla → «Continuar» → victoria.
- **Resultado esperado:** Las de la reserva salen apagadas, con el motivo («Reserva») visible sobre el sprite, su `acumulada/umbral` bajo la barra vacía y sin `+N`; las que participaron, con su `+N`; ningún rótulo flotante queda bajo un sprite.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-902/victoria-reserva.png`.
