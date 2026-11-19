---
id: TC-468
type: test
title: "Batalla nocturna: ajustes de luz de los dos bandos y tablero teñido"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-047, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-batalla.spec.ts]
  related: [DEC-054]
---

# TC-468 — Batalla nocturna: ajustes de luz de los dos bandos y tablero teñido

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-047]]
- **Datos de prueba:** senda con el reloj al empezar la franja «noche» y la primera unidad a 1 PV, en despliegue tras marchar (luz «noche» comprobada en el guardado). Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** continuar; comprobar los ajustes por unidad propia y rival y el aviso de cicatriz; desplegar.
- **Resultado esperado:** la pantalla previa enseña la luz «noche» y, por unidad, los ajustes de pendiente.ajustes y pendiente.ajustesRival; la unidad malherida avisa «si cae, se llevará una cicatriz»; la batalla lleva data-luz=noche en el contenedor y en la cabecera, y el lienzo del tablero tiene un filtro de tinte.
- **Evidencia:** `tests/evidence/<fecha>/TC-468/`: `01-antes-de-la-batalla-nocturna.png`, `02-tablero-tenido-de-noche.png`.
