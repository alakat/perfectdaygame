---
id: TC-301
type: test
title: "La IA encadenada a velocidad 0 no provoca el aviso de React «Maximum update depth exceeded»"
status: vigente
tags: [test, error-path, regresion, nivel-e2e, hito-H3]
relations:
  traces_to: [HU-032, HU-033]
---

# TC-301 — La IA encadenada a velocidad 0 no provoca el aviso de React

- **Tipo:** regresión (fallo menor conocido desde F2, corregido el 2026-11-17)
- **Nivel:** E2E (Playwright, partida de práctica local sin servidor)
- **Causa raíz:** `MatchScreen` reiniciaba la selección en un `useEffect` en cada activación; con la IA de los dos bandos a velocidad 0 (`ia=0&anim=0`) las activaciones se encadenan y React superaba su límite de 50 actualizaciones anidadas. Ahora el reinicio se hace durante el render.
- **Datos de prueba:** semilla 11, `ia=0`, `anim=0`, «IA juega por mí» activada (la IA juega los dos bandos).
- **Pasos:** iniciar práctica, activar «IA juega por mí» y esperar al fin de la partida, recogiendo los errores de consola.
- **Resultado esperado:** la partida termina y no aparece ningún error de consola «Maximum update depth exceeded».
- **Evidencia:** `tests/evidence/<fecha>/TC-301/` (captura del fin de partida).
