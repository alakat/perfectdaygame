---
id: TC-914
type: test
title: "La escena cubre la pantalla y nada se solapa a 1280×720, 1920×1080 y en móvil"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-titulo.spec.ts, apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  related: [DEC-094, DEC-091, DEC-086]
---

# TC-914 — La escena cubre la pantalla y nada se solapa a 1280×720, 1920×1080 y en móvil

- **Tipo:** camino alternativo (resoluciones)
- **Nivel:** E2E (Playwright, 1280×720, 1920×1080 y 390×844)
- **Historia de usuario o requisito:** [[ESP-011]]; pantalla de título «mesa de guerra» de [[DEC-094]].
- **Datos de prueba:** Senda inyectada (1280 y 1920); almacenamiento vacío (390×844).
- **Pasos:** Abrir `/` en cada resolución y medir escena, logotipo, menú y placas.
- **Resultado esperado:** A 16:9 la escena cubre exactamente la ventana, el menú cae sobre la madera, el logotipo no se solapa con el menú y las placas no se solapan entre sí; sin desplazamiento horizontal. En 390×844 el menú va centrado bajo el logotipo y se puede usar.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-914/01-portada-1280x720.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-914/01-portada-1920x1080.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-914/01-portada-estrecha.png`. Copia para revisión: `okf/arte/exp-arte/t-TC-914-01-portada-1280x720.png`; `okf/arte/exp-arte/t-TC-914-01-portada-1920x1080.png`; `okf/arte/exp-arte/t-TC-914-01-portada-estrecha.png`.
