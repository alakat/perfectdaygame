---
id: TC-131
type: test
title: "Un jugador crea una unidad con arma nueva y otro la ve en la creación de ejército"
status: vigente
tags: [test, hu, happy-path, nivel-e2e, hito-H4, f4]
relations:
  traces_to: [HU-016, REQ-022]
  depends_on: [DS-320]
  implemented_by: [tests/e2e/f4-editor.spec.ts]
  related: [DEC-039, DEC-040]
---

# TC-131 — Un jugador crea una unidad con arma nueva y otro la ve en la creación de ejército

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright; servidor falso del cliente en F4 carril C, servidor real en la integración)
- **Historia de usuario:** [[HU-016]] — Crear una unidad en el editor de unidades
- **Requisitos:** [[REQ-022]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Servidor falso del cliente (`?falso=1`, [[DS-320]]): jugadora «Ana» con el proveedor de pruebas; catálogo migrado; arquero original como base. Contra el servidor real (dos navegadores, «Elena» y «Fede») en [[TC-340]].
- **Pasos:** Ana abre el editor desde la portada, duplica el arquero, crea el arma nueva «Arco largo» (manhattan 2–4: con 2–5 serían 56 casillas, por encima del límite de balance de 40, [[DEC-038]]) y la pone como acción 1, elige el sprite `sprite.archer.2`, declara el coste mínimo con «Ajustar al mínimo», espera la validación y publica; vuelve al lobby, crea partida contra la IA y compone su ejército con la unidad publicada; juega.
- **Resultado esperado:** Validación en vivo sin errores, coste mínimo y ficha visibles; publicación aceptada (versión 1, id `unit.p…`); la unidad aparece en la creación de ejército con «Ana · v1» sin reiniciar nada; el rival la usa también y el tablero la dibuja con `sprite.archer.2` (las originales, con la inicial).
- **Evidencia:** `tests/evidence/<fecha>/TC-131/` (capturas: mis unidades vacía, editor válido, publicada, ejército, partida con sprite). E2E: `tests/e2e/f4-editor.spec.ts`.
- **Estado:** implementado (F4 carril C, 2026-11-17) con el servidor falso; la variante contra el servidor real es [[TC-340]] (integración F4).
