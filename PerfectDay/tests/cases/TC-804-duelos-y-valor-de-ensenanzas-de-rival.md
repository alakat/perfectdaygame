---
id: TC-804
type: test
title: "Enseñanzas de rival: duelos frente a las enseñanzas base y valor en las políticas"
status: vigente
tags: [test, happy-path, nivel-integracion, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r3-ensenanzas.test.ts]
  related: [DEC-074]
---

# TC-804 — Enseñanzas de rival: duelos frente a las enseñanzas base y valor en las políticas

- **Tipo:** camino feliz
- **Nivel:** integración (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (carril S, ESP-010 §4.9, ESP-012 §9 paso 8, BRIEF-S §6 (S3-04 (a) y (b)))
- **Datos de prueba:** `senda.json` real; semillas 1 a 40 (o `PD_DUELOS_SEMILLAS` para medir la lista final). Cada senda de La Guardia la juega «cauto» hasta su primera élite o jefe; allí se rejuega el primer asalto con cada pieza enseñada a su unidad del duelo (soldado solo con un arma; soldado y sanadora con un hechizo; las tres con un apoyo). Artículos de mercado construidos a mano para el valor.
- **Pasos:** `dueloDeEnsenanza` sobre una senda en batalla; `duelosDeEnsenanzas` y `veredictoEnsenables`; `valorDeArticulo` con una enseñanza de rival y otra base del mismo tipo.
- **Resultado esperado:** el duelo no cambia la senda de entrada y su PV restante está entre 0 y 1; con una unidad que no existe, null. La tabla trae todas las candidatas de `rivales.ensenables` y enseñanzas base de los tres tipos, con partidas, ganadas y puntos entre 0 y 100; el veredicto marca «entra» si y solo si los puntos de la candidata quedan entre la base más floja y la más fuerte de su tipo. Una enseñanza de rival vale lo mismo que una base de su tipo (su precio sin el recargo); otro artículo vale su precio. No se comprueba ningún indicador (ESP-012 §8.1).
- **Evidencia:** `tests/evidence/<fecha>/TC-804/duelos.json` (tabla y veredicto) y `valor.json`.
