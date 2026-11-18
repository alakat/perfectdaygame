---
id: TC-361
type: test
title: "Un día inválido se sustituye por el reto de hoy"
status: vigente
tags: [test, error-path, nivel-unitario, ola-1, reto-diario]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola1-reto.test.ts]
  related: [DEC-043]
---

# TC-361 — Día inválido en el reto diario

- **Tipo:** camino de error
- **Nivel:** unitario (Vitest, cliente)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** días `2026-11-17` (anterior al primer reto), `2026-02-30`, `2026-13-01`, `20261120`, `mañana`, cadena vacía; hoy = 2026-12-01.
- **Pasos:** resolver cada día pedido; calcular números de reto; generar un reto con un día imposible; pedir el reto de `ayer` a las 23:30 UTC.
- **Resultado esperado:** los días válidos se respetan; los inválidos devuelven hoy con la marca de inválido; el número del reto es 1 el 2026-11-18 y null antes; el generador lanza con un día imposible; la URL con día incorrecto juega la semilla de hoy (20261201).
- **Evidencia:** `tests/evidence/<fecha>/TC-361/` (JSON con la resolución de cada día).
