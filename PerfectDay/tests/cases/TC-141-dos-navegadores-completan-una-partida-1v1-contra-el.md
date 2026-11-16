---
id: TC-141
type: test
title: "Dos navegadores completan una partida 1v1 contra el servidor autoritativo"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-021, REQ-030, REQ-035]
---

# TC-141 — Dos navegadores completan una partida 1v1 contra el servidor autoritativo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-021]] — Enviar intenciones al servidor autoritativo
- **Requisitos:** [[REQ-030]], [[REQ-035]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Proveedor OAuth falso con 'ana' y 'bruno'; mapa 10×10 original; 2 unidades fijas por bando; semilla 1.
- **Pasos:** Ana y Bruno se unen a la sala y alternan intenciones hasta que un bando es aniquilado.
- **Resultado esperado:** Ambos navegadores muestran el mismo estado tras cada evento y PartidaTerminada; capturas de inicio, combate y fin.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-141/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
