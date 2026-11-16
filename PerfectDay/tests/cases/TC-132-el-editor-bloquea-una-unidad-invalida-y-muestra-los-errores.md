---
id: TC-132
type: test
title: "El editor bloquea una unidad inválida y muestra los errores por campo"
status: borrador
tags: [test, hu, error-path, nivel-e2e, hito-H4, pendiente-implementacion]
relations:
  traces_to: [HU-016, REQ-022]
---

# TC-132 — El editor bloquea una unidad inválida y muestra los errores por campo

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-016]] — Crear una unidad en el editor de unidades
- **Requisitos:** [[REQ-022]]
- **Hito:** H4 — Creación de unidades (se implementa en la fase F4)
- **Datos de prueba:** Unidad con ATQ 15 (fuera de rango 0–10) y nombre vacío.
- **Pasos:** Rellenar el formulario e intentar guardar; repetir forzando el envío al servidor con la API.
- **Resultado esperado:** Botón de guardado deshabilitado con mensajes en ATQ y nombre; la API devuelve 400 con los mismos errores, mostrados por campo.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-132/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
