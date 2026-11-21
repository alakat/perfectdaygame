---
id: TC-462
type: test
title: "Victoria segura, medidor del tramo, «Continuar» y tras la batalla"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-043, ESP-009, ESP-012]
  implemented_by: [tests/e2e/ola3-senda-batalla.spec.ts]
  related: [DEC-054]
---

# TC-462 — Victoria segura, medidor del tramo, «Continuar» y tras la batalla

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** guardado de «victoria segura» (un solo rival de rango 1) construido en senda-fixtures.ts; «IA juega por mí». Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** desplegar; comprobar la cabecera de la batalla, la luz del contenedor y las ayudas; jugar con «IA juega por mí»; pulsar «Continuar»; pasar a botín.
- **Resultado esperado:** la batalla usa la pantalla de partida con data-modo «senda», contenedor con data-luz y cabecera con el reloj de tramos compacto, el rival y el medidor del tramo (UT por tramo de utPerStretch), sin equivalencia en minutos, y el marco del tablero con el filete del color de la franja (`var(--pd-<franja>)`); al terminar, la senda ya está resuelta y guardada; el botón dice «Continuar»; tras la batalla, los tramos son battleStretches(ut) y la cabecera (día, franja y tramo) avanza esos tramos desde el reloj de inicio; después se ve el botín.
- **Evidencia:** `tests/evidence/<fecha>/TC-462/`: `01-antes-de-la-batalla.png`, `02-batalla-con-cabecera-de-la-senda.png`, `03-fin-de-la-partida-con-continuar.png`, `04-tras-la-batalla.png`, `05-botin.png`.
