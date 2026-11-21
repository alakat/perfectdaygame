---
id: TC-648
type: test
title: "Argumentos v2 del simulador: modo, --set y --hilos"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-args.test.ts]
  related: [DEC-074, DEC-080]
---

# TC-648 — Argumentos v2 del simulador: modo, --set y --hilos

- **Tipo:** camino feliz
- **Nivel:** integración (vitest; lanza `apps/sim` como proceso)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-012 §9, BRIEF-S §4, S1-02)
- **Datos de prueba:** línea de órdenes con los cinco posicionales, `--modo=permanente`, tres `--set` (con espacio y con `=`) y `--hilos=2`; senda.json real con `--set` sobre `reloj.utPorTramo` y `experiencia.umbrales.2`; simulador con 3 sendas por grupo, todas las políticas, fecha ficticia 1999-01-01 y `--set reloj.utPorTramo=12`.
- **Pasos:** `parseSimArgs`; `aplicarSets` y `parseSendaConfig` sobre el JSON en bruto; lanzar el simulador con `--hilos=1` y con `--hilos=2` y comparar los cuatro ficheros de informe (los dos modos, JSON y Markdown), que se borran al terminar.
- **Resultado esperado:** los argumentos se leen con su valor (el último `--set` sobre una ruta gana); el original no cambia y la configuración ajustada es válida; el simulador escribe `<fecha>-v2-r1-permanente` y `-clasico` y los informes son idénticos byte a byte con 1 y 2 hilos, con el modo y los `--set` en sus argumentos.
- **Evidencia:** `tests/evidence/<fecha>/TC-648/` (argumentos.json, aplicar-sets.json, hilos.json y los dos informes del modo permanente con cada número de hilos).
