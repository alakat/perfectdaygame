---
id: TC-916
type: test
title: "Lógica del menú de título: foco inicial, navegación y submenús"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/test/exp-cartucho-titulo.test.ts, apps/client/src/ui/portadaMenu.ts, apps/client/src/ui/Portada.tsx]
  related: [DEC-094]
---

# TC-916 — Lógica del menú de título: foco inicial, navegación y submenús

- **Tipo:** camino feliz y alternativos (sin senda, entrada deshabilitada)
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; menú de seis entradas de [[DEC-094]].
- **Datos de prueba:** estados del menú con y sin senda guardada; marcado de `Portada` con el manifiesto promovido.
- **Pasos:** llamar a `entradasMenu`, `estadoInicial`, `moverSeleccion`, `seleccionar`, `elegir` y `volver`; pintar `Portada` con `renderToStaticMarkup`.
- **Resultado esperado:** seis entradas en orden; foco inicial en CONTINUAR con senda y en NUEVA SENDA sin ella; ↑/↓ dan la vuelta y saltan la deshabilitada; Escaramuza y Opciones abren sus submenús y «Volver»/Esc regresan a la entrada de origen; el marcado lleva la escena de título, el logotipo y los `data-testid`, sin el lema ni la cinta.
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
