---
id: TC-890
type: test
title: "Menú de acciones fijo encima de la unidad con zoom y con la activa en un borde"
status: vigente
tags: [test, happy-path, nivel-e2e, combate, exp-cartucho, menu-acciones]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-menu.spec.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-086, DEC-077, DEC-084]
---

# TC-890 — Menú de acciones fijo encima de la unidad con zoom y con la activa en un borde

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[ESP-011]] (pantalla de combate); petición de Miki del 2026-12-03 que modifica [[DEC-086]] regla 5: el menú de acciones deja de flotar junto a la unidad activa y va fijo en la columna izquierda, encima de la ventana de la unidad.
- **Datos de prueba:** Ninguno inyectado: práctica `semilla=7`, ejército `soldier,lancer,archer`, a 1600×900 y a 1280×720; batalla de La Senda inyectada con `senda-fixtures` (cabecera alta) a 1280×720.
- **Pasos:** Inicio → zoom al máximo (botón «+» hasta el tope) y «Mover» → zoom al mínimo → zoom al máximo y arrastrar la cámara hasta dejar la unidad activa en el borde derecho, y después bajo la propia columna izquierda → encuadrar, «Mover» y clic en una casilla resaltada.
- **Resultado esperado:** En todos los pasos el menú (`combate-botonera`) está dentro de la ventana, a la izquierda, en el mismo sitio (x, y y ancho idénticos), justo encima de la ventana de la unidad (sin solaparse), sin tocar el registro inferior ni el chip superior; «Mover» se ve entero y funciona (resalta casillas y el movimiento se envía). Si no cabe todo, la ventana de la unidad se encoge y hace scroll.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-890/` (`1600x900-01-inicio.png` … `1600x900-05-activa-bajo-el-menu.png`, lo mismo con `1280x720-*`, `senda-1280x720-01-inicio.png`, `senda-1280x720-02-zoom-maximo.png`).
