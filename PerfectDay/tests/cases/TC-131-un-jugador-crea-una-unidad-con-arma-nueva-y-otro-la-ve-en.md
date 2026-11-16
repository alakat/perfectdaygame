---
id: TC-131
type: test
title: "Un jugador crea una unidad con arma nueva y otro la ve en la creación de ejército"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-016, REQ-022]
---

# TC-131 — Un jugador crea una unidad con arma nueva y otro la ve en la creación de ejército

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-016]] — Crear una unidad en el editor de unidades
- **Requisitos:** [[REQ-022]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Proveedor OAuth falso con los jugadores 'ana' y 'bruno'; catálogo migrado; arquero original como base.
- **Pasos:** Ana duplica el arquero, crea un arma nueva (Manhattan 2–4), elige sprite, guarda; Bruno abre la creación de ejército.
- **Resultado esperado:** Guardado aceptado; la unidad aparece en la lista de Bruno con autor 'ana' sin reiniciar el servidor; capturas del editor y de la lista.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-131/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
