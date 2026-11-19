---
id: TC-549
type: test
title: "Texto para compartir"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/share.test.ts]
---

# TC-549 — Texto para compartir

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real con una puntuación de prueba en la que solo puntúa el jefe (1 234 por jefe, para ver el separador de miles); sendas terminadas a medida (semilla 77 y senda del día 2026-11-19) con el reloj en el día 4 a las 19:40 o el día 2 a las 07:05, batallas, muertes y días perfectos fijados.
- **Pasos:** llamar a `shareText` en una victoria con 2 días perfectos, una senda perfecta, una victoria con 1 día perfecto, una derrota ante «La Furia», un abandono, una senda del día y una senda en curso.
- **Resultado esperado:** el texto exacto de ESP-009 §4.6: tres líneas sin salto final, «semilla» o «senda del día», el jefe final vencido, la derrota ante el rival o el abandono con día y hora a dos dígitos, batallas ganadas y muertes; «1 día perfecto» en singular; «Senda perfecta · » delante en la senda perfecta; puntos con los miles separados por un espacio; una senda en curso da "".
- **Evidencia:** `tests/evidence/<fecha>/TC-549/textos.json`.
