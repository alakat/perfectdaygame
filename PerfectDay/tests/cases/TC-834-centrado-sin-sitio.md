---
id: TC-834
type: test
title: "[alternativo] Centrado del combate cuando el bloque no cabe o no hay sitio para desplazar"
status: vigente
tags: [test, error-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-061, REQ-092, ESP-011]
  implemented_by: [apps/client/test/senda2-ajustes.test.ts]
  related: [DEC-084]
---

# TC-834 — [alternativo] Centrado del combate cuando el bloque no cabe o no hay sitio para desplazar

- **Tipo:** camino de error o alternativo
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-061]], [[REQ-092]] (ajustes de Miki tras jugar La Senda v2, comentario 3 (cambio 3); [[DEC-084]])
- **Datos de prueba:** catálogo base y `senda.json` reales; partida de hot-seat semilla 7 cuando hace falta un estado.
- **Pasos:** Llamar a `desplazamientoCentrado` con un bloque que cabe, otro que no cabe y otro arriba del todo.
- **Resultado esperado:** Si el bloque cabe se centra entero; si no, se centra el tablero; nunca se desplaza a negativo.
- **Evidencia:** `tests/evidence/<fecha>/TC-834/` (JSON con los valores comprobados).
