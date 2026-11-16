---
id: TC-166
type: test
title: "Mover con resaltados envía la intención y anima la ruta"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H2, pendiente-implementacion]
relations:
  traces_to: [HU-033, REQ-060]
---

# TC-166 — Mover con resaltados envía la intención y anima la ruta

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-033]] — Usar el tablero con resaltados
- **Requisitos:** [[REQ-060]]
- **Hito:** H2 — Vertical slice (se implementa en la fase F2)
- **Datos de prueba:** Partida del vertical slice; unidad activa con MOV 3.
- **Pasos:** Pulsar 'Mover', clic en una casilla resaltada; después pulsar 'Atacar' sobre un enemigo a alcance.
- **Resultado esperado:** Casillas resaltadas = alcanzables del núcleo de reglas; animación por la ruta del evento; resaltado del alcance del arma; capturas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-166/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
