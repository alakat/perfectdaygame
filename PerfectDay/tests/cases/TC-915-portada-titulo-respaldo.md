---
id: TC-915
type: test
title: "Respaldo sin el asset: escena anterior y, sin ningún asset, diorama procedural"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-titulo.spec.ts, apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  related: [DEC-094, DEC-091, DEC-086]
---

# TC-915 — Respaldo sin el asset: escena anterior y, sin ningún asset, diorama procedural

- **Tipo:** error / respaldo
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pantalla de título «mesa de guerra» de [[DEC-094]].
- **Datos de prueba:** Peticiones a `/arte/titulo/**` abortadas; después, todas las de `/arte/**`.
- **Pasos:** Abrir `/` con cada bloqueo y comprobar la escena y el menú.
- **Resultado esperado:** Sin `escena-titulo-mesa`, se pinta `escena-portada` con el logotipo PNG arriba; sin assets, el logotipo de texto y el diorama procedural (DEC-039); en los dos casos, las seis placas.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-915/01-respaldo-escena-portada.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-915/02-respaldo-procedural.png`. Copia para revisión: `okf/arte/exp-arte/t-TC-915-01-respaldo-escena-portada.png`; `okf/arte/exp-arte/t-TC-915-02-respaldo-procedural.png`.
