---
id: TC-903
type: test
title: "[alternativo] Derrota: no hay Experiencia que enseñar"
status: vigente
tags: [test, camino-error, nivel-e2e, senda, exp-cartucho, derrota, experiencia]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-experiencia.spec.ts, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-066, DEC-125]
---

# TC-903 — [alternativo] Derrota: no hay Experiencia que enseñar

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]] §5.8; regla cerrada 11 (una derrota termina la senda).
- **Datos de prueba:** Batalla ya terminada con derrota (`batallaTerminada((r) => !r.ganada, malherida)`): la compañía entra a 1 PV porque, con el presupuesto rival de la senda larga ([[DEC-125]]), la primera batalla con la compañía sana ya no se pierde con ninguna semilla.
- **Pasos:** Retomar la batalla → «Continuar» en el fin de partida.
- **Resultado esperado:** «Tras la batalla» con `data-ganada="false"` y sin la sección de Experiencia (el núcleo no emite `experienciaGanada` en una derrota).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-903/derrota-sin-experiencia.png`.
