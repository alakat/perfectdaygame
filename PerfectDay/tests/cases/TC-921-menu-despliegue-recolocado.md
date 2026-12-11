---
id: TC-921
type: test
title: "Menú del despliegue recolocado cerca del borde de una ventana pequeña"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, pendientes, p-01]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/exp-cartucho-pendientes-tablero.spec.ts, apps/client/src/ui/senda/TableroDespliegue.tsx, apps/client/src/ui/senda/menuDespliegue.ts]
  related: [DEC-086]
---

# TC-921 — Menú del despliegue recolocado cerca del borde de una ventana pequeña

- **Tipo:** camino alternativo (sin sitio)
- **Nivel:** E2E (Playwright, 1024×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-01 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** La misma senda que TC-920; ventana de 1024×640 y tres pasos de zoom.
- **Pasos:** Acercar tres veces → pulsar la pieza propia más baja de la pantalla → comprobar el menú.
- **Resultado esperado:** El menú queda entero dentro de la ventana y sin tapar a la unidad; si no cabe a la derecha o abajo se recoloca (a la izquierda o subiendo lo justo, anotado en `data-lado`/`data-subido`).
- **Evidencia:** `tests/evidence/<fecha>/EXP-CARTUCHO/TC-921/01-menu-recolocado.png`. Copia para revisión: `okf/arte/exp-arte/pt-TC-921-01-menu-recolocado.png`.
