---
id: TC-1020
type: test
title: "Estado aplicado jugando (Daga envenenadora) visible en el tablero, la ventana de la unidad y la ficha"
status: vigente
tags: [test, happy-path, nivel-e2e, ola31, pendientes, p-17]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [tests/e2e/ola31-estados.spec.ts, tests/e2e/ola31.ts, apps/client/src/ui/combate/EstadosUnidad.tsx, apps/client/src/ui/combate/PanelUnidad.tsx, apps/client/src/ui/combate/cartucho-combate.css, apps/client/src/ui/base/Ayuda.tsx, apps/client/src/ui/senda/Compania.tsx, apps/client/src/ui/senda/Batalla.tsx, apps/client/src/game/senda/ficha.ts]
  depends_on: [tests/e2e/combate-fixtures.ts]
  related: [TC-925, DEC-079, DEC-092]
---

# TC-1020 — Estado aplicado jugando, visible en el tablero, la ventana de la unidad y la ficha

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]]; pendiente P-17 (reabre P-09) de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** batalla de La Senda (`escenario()` de `combate-fixtures.ts`) con el Asesino activo en (3,3) y el Acechador (B1) en (4,3). **Ningún estado preparado**: el test comprueba que nadie tiene estados al empezar.
- **Pasos:** Continuar → elegir «Daga envenenadora» → pulsar al Acechador → soltar el arma → comprobar el icono en el tablero y su popup → pulsar al Acechador → comprobar la ventana de la unidad y su popup → «Ficha completa».
- **Resultado esperado:** el núcleo aplica «Envenenado»; el icono junto a la mini está dentro de la pantalla y nada lo tapa (comprobado sin desplazar la página); el popup dice «Pierde el 10 % de su vida máxima cada 10 UT», «Quedan N UT (hasta la UT M)» y «Próximo efecto en N UT»; la ventana de la unidad enseña «Envenenado N UT» a la vista; la ficha de La Senda lista los estados de la batalla con efecto y duración.
- **Evidencia:** `tests/evidence/<fecha>/OLA31/TC-1020/01-tablero-<pantalla>.png`, `02-tablero-popup-<pantalla>.png`, `03-ventana-popup-<pantalla>.png`, `04-ficha-<pantalla>.png`. Copia para revisión: `okf/arte/exp-arte/o31-TC-1020-*.png`.
