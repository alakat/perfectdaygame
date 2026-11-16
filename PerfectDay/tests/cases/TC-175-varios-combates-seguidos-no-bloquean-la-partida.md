---
id: TC-175
type: test
title: "Varios combates seguidos no bloquean la partida"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-037, REQ-064]
---

# TC-175 — Varios combates seguidos no bloquean la partida

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-037]] — Leer el registro de combate
- **Requisitos:** [[REQ-064]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Ataque preparado que vence justo tras otro ataque.
- **Pasos:** Ejecutar ambos sin interactuar con la interfaz.
- **Resultado esperado:** Ningún modal; dos entradas en orden; la siguiente activación empieza sin intervención; capturas.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-175/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
