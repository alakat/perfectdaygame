---
id: TC-765
type: test
title: "Una unidad marcada en `avisos` enseña su insignia con el texto en el tablero y en la línea de tiempo"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-060, REQ-091, ESP-012]
  implemented_by: [tests/e2e/v2-combate.spec.ts]
  related: [DEC-077]
---

# TC-765 — Una unidad marcada en `avisos` enseña su insignia con el texto en el tablero y en la línea de tiempo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[HU-060]], [[REQ-091]] (carril U, ESP-012 §7.2, tarea U2-01)
- **Datos de prueba:** hot-seat, semilla 7, `anim=0&ia=0`, 1440 × 900; avisos `{ B1: "Lleva Sentencia" }` aplicados con el gancho de pruebas `window.__pdAvisos`, que hace lo mismo que pasar la propiedad `avisos` a `MatchScreen`.
- **Pasos:** comprobar que sin avisos no hay ninguna insignia; marcar B1; pasar el puntero por su insignia del tablero y por su ficha de la línea de tiempo; quitar los avisos.
- **Resultado esperado:** sin avisos no hay insignias; con el aviso, B1 tiene una insignia sobre su casilla del tablero y otra en su ficha de la línea de tiempo; el tooltip de las dos dice «Lleva Sentencia»; las demás unidades no tienen insignia; al quitar los avisos desaparecen.
- **Evidencia:** `tests/evidence/<fecha>/TC-765/`: capturas numeradas por paso (`NN-<paso>.png`).
