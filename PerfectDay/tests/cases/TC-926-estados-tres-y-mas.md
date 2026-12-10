---
id: TC-926
type: test
title: "Más de tres estados: tres iconos y «+N» con el resto; sin estados, nada"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, pendientes, p-09]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, tests/e2e/estados-fixtures.ts, apps/client/src/ui/combate/EstadosUnidad.tsx]
  related: [DEC-079, DEC-121]
---

# TC-926 — Más de tres estados: tres iconos y «+N» con el resto; sin estados, nada

- **Tipo:** camino alternativo (muchos estados y unidad sin estados)
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-09 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** La batalla de TC-925 (B1 con Sangrado, Escudo roto, Lastre, Veneno fuerte y Coraza arcana; B2 sin estados).
- **Pasos:** Comprobar la columna de B1 → acercar con la rueda del ratón sobre B1 (tres pasos; el zoom alrededor del puntero la deja fija en pantalla: con los botones, que acercan hacia el centro de la zona útil de [[DEC-121]], la columna de estados acababa bajo la cabecera) → pasar el ratón por «+2» y por Sangrado.
- **Resultado esperado:** B1 lleva tres iconos y «+2»; el popup de «+2» lista Veneno fuerte y Coraza arcana con su efecto y UT; el de Sangrado dice «Pierde el 5 % de su vida máxima cada 10 UT» y «Próximo efecto en N UT»; B2 no lleva iconos.
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-926/01-b1-tres-y-mas.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-926/02-b1-popup-mas.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-926/03-b1-popup-sangrado.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-926-01-b1-tres-y-mas.png`; `okf/arte/exp-arte/pt-TC-926-02-b1-popup-mas.png`; `okf/arte/exp-arte/pt-TC-926-03-b1-popup-sangrado.png`.
