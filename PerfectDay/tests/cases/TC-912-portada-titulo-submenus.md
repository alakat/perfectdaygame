---
id: TC-912
type: test
title: "Submenús Escaramuza y Opciones con «Volver» y Esc"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-titulo.spec.ts, apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  related: [DEC-094, DEC-091, DEC-086]
---

# TC-912 — Submenús Escaramuza y Opciones con «Volver» y Esc

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pantalla de título «mesa de guerra» de [[DEC-094]].
- **Datos de prueba:** Almacenamiento vacío.
- **Pasos:** ESCARAMUZA → comprobar entradas → «Volver» → OPCIONES → Esc → ESCARAMUZA → Práctica contra la IA.
- **Resultado esperado:** Escaramuza enseña Práctica contra la IA, Hot-seat, Puzles tácticos y Volver (`iniciar-practica`, `iniciar-hotseat`, `puzles`); Opciones, Tutorial jugable y Enciclopedia; «Volver» y Esc regresan con la selección en la entrada de origen; Práctica arranca la partida (`data-modo=practica`).
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-912/01-submenu-escaramuza.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-912/02-submenu-opciones.png`. Copia para revisión: `okf/arte/exp-arte/t-TC-912-01-submenu-escaramuza.png`; `okf/arte/exp-arte/t-TC-912-02-submenu-opciones.png`.
