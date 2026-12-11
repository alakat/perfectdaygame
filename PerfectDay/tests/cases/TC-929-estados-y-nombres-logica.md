---
id: TC-929
type: test
title: "Estados visibles (datos del núcleo), resumen «+N», cobertura de iconos y nombres sin código"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, exp-cartucho, pendientes]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/exp-cartucho-pendientes.test.ts, apps/client/src/game/estados.ts, apps/client/src/ui/combate/EstadosUnidad.tsx, apps/client/src/game/combatLog.ts, tests/e2e/estados-fixtures.ts]
  related: [DEC-079, DEC-087, DEC-089]
---

# TC-929 — Estados visibles (datos del núcleo), resumen «+N», cobertura de iconos y nombres sin código

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]]; pendientes P-08, P-09 de [[PEND-EXP-CARTUCHO]].
- **Datos de prueba:** Estado de partida de La Senda con «Marchito» en A1 y cinco estados en B1 (`batallaConEstados`); estado inventado sin definición ni icono; unidad caída.
- **Pasos:** Llamar a `estadosDeUnidad`, `resumenEstados`, `textoEstado`, `unidadesConEstados`, `unitLabel` y `describeEvent`; pintar `EstadosUnidad` y `PanelUnidad` con `renderToStaticMarkup`.
- **Resultado esperado:** Marchito da «Fuerza (FUE) −2», «Ataque (ATQ) −1» y las UT que quedan del estado de la partida; En llamas da su porcentaje y el próximo efecto de la pila; Coraza arcana es «mejora»; el tablero enseña 3 iconos y «+2», la ventana los 5; los 14 estados del núcleo tienen icono en `hoja-estados`; un estado desconocido usa el genérico; una unidad caída no enseña estados; registro y ventana nombran sin `[AB]n` y conservan el id en `data-unidad`/`actor.id`.
- **Evidencia:** `tests/evidence/<fecha>/TC-929/*.json` y salida de Vitest en `tests/results/unit.json`.
