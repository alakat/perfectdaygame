---
id: TC-437
type: test
title: "El pronóstico y la fila fantasma no desplazan los paneles de abajo"
status: vigente
tags: [test, alternativo, nivel-e2e, ola-2, borrador]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [tests/e2e/ola2-borrador.spec.ts]
  related: [DEC-048, DEC-053]
---

# TC-437 — El pronóstico y la fila fantasma no desplazan los paneles de abajo

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, modo práctica local)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** partida de práctica con semilla 7, `ia=40`, `anim=0`, `ejercito=soldier,lancer`; se avanza con «Jugada de la IA» hasta tener objetivo.
- **Pasos:** medir ficha, pila y registro; señalar el objetivo; señalar «Esperar»; retirar el ratón.
- **Resultado esperado:** con el pronóstico y la fila fantasma visibles, ficha, pila y registro conservan posición y altura; al desaparecer la fila fantasma el registro sigue en el mismo sitio.
- **Evidencia:** `tests/evidence/<fecha>/TC-437/` (capturas).
