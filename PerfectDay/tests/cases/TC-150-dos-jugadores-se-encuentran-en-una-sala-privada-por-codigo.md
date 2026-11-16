---
id: TC-150
type: test
title: "Dos jugadores se encuentran en una sala privada por código"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-025, REQ-031]
---

# TC-150 — Dos jugadores se encuentran en una sala privada por código

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-025]] — Usar el lobby y las salas
- **Requisitos:** [[REQ-031]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Proveedor OAuth falso con 'ana' y 'bruno'.
- **Pasos:** Ana crea una sala privada; Bruno introduce el código; un tercer navegador ve la lista pública.
- **Resultado esperado:** Bruno entra en la sala de Ana; la sala privada no aparece en la lista pública; capturas de ambos navegadores.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-150/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
