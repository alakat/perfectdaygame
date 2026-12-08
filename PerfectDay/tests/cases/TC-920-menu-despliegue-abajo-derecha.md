---
id: TC-920
type: test
title: "Menú contextual del despliegue abajo a la derecha de la unidad"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, pendientes, p-01]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/menuDespliegue.ts]
  related: [DEC-086, DEC-092]
---

# TC-920 — Menú contextual del despliegue abajo a la derecha de la unidad

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-01 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** Senda en el despliegue de la primera parada (`conPlazas(marchar(conPrimeraParada("batalla", nueva())), 3)`), tres unidades colocadas.
- **Pasos:** Abrir el despliegue → pulsar la primera pieza propia → comprobar el menú → pulsar otra pieza.
- **Resultado esperado:** El menú (`cdp-menu-ancla`, `data-lado="derecha"`, `data-subido="false"`) arranca a la derecha del centro de la unidad y por debajo de sus pies, se despliega hacia abajo, no se solapa con la pieza y cabe en la ventana; con otra pieza señalada sigue la misma regla.
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-920/01-menu-abajo-derecha.png`; `tests/evidence/<fecha>/EXP-CARTUCHO/TC-920/02-menu-otra-unidad.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-920-01-menu-abajo-derecha.png`; `okf/arte/exp-arte/pt-TC-920-02-menu-otra-unidad.png`.
