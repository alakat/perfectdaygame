---
id: TC-379
type: test
title: "Una cuenta sin partidas puntuadas ve su fila aparte, sin posición ni variación"
status: vigente
tags: [test, error, nivel-e2e, ola-1, lobby]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-competir.spec.ts]
  related: [DEC-046]
---

# TC-379 — Una cuenta sin partidas puntuadas ve su fila aparte, sin posición ni variación

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, servidor falso)
- **Historia de usuario:** pendiente (hoja de ruta [[ESP-007]])
- **Datos de prueba:** servidor falso sin `clasificado=1`: la cuenta propia (Nuria) no ha jugado ninguna partida puntuada.
- **Pasos:** Entrar al lobby como Nuria.
- **Resultado esperado:** la tabla muestra las 4 filas de ejemplo y ninguna resaltada; debajo, la fila propia «Nuria: 1000 puntos. Aún no has jugado ninguna partida puntuada»; no hay aviso de variación.
- **Evidencia:** `tests/evidence/<fecha>/TC-379/` (capturas).
