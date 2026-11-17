---
id: DS-340
type: dataset
title: "Escenarios de H4 contra el servidor real (integración F4)"
status: vigente
tags: [dataset, f4, unidades, editor, servidor-real, integracion]
relations:
  traces_to: [ESP-006, HU-016, HU-017, HU-018, REQ-022, REQ-023, REQ-024]
  depends_on: [DS-006]
  related: [DEC-036, DEC-037, DEC-038]
---

# DS-340 — Escenarios de H4 contra el servidor real

Datos de los E2E de `tests/e2e/f4-online.spec.ts` (TC-340..TC-342), que corren contra el servidor real levantado por Playwright con el proveedor de identidad falso (`PD_AUTH_FAKE=1`) y la base de datos desechable `tests/results/e2e.sqlite`.

- **Cuentas:** «Elena» (autora), «Fede» (rival que usa la unidad) y «Gael» (no autor). Distintas de Ana/Bruno de `f3-online.spec.ts` para que los dos ficheros puedan correr en paralelo (una cuenta solo puede estar en una partida).
- **Nombres únicos por ejecución:** la base de datos de E2E persiste entre ejecuciones; cada nombre de unidad lleva un sufijo aleatorio corto (p. ej. «Falangista xn6sf»).
- **TC-340 (editor):** soldado nuevo con el arma nueva «Sarisa» (cruz 1–2) como acción 1, `sprite.soldier.2`, coste base ajustado al mínimo («Ajustar al mínimo»). Fede compone rango 1 con esa unidad y un arquero; Elena, soldado y arquero; mapa `map.original_10x10`, despliegue automático, «IA juega por mí» en los dos.
- **TC-341 (editor):** arquero nuevo con ATQ 8 (dentro del esquema 0–10 pero por encima del límite de balance 6, `rules.balance.attrMax`) y coste base 1 (por debajo del mínimo point-buy).
- **TC-342 (API directa):** paquetes de [[DS-006]] con el nombre cambiado: `unit-bundle-coste-insuficiente.json` (coste 10 < mínimo), `unit-bundle-fuera-de-balance.json` (ATQ 8, DEF 6) y `unit-bundle-valido.json` (versión 1 de Elena, que luego Gael intenta sobrescribir con `PUT`).
