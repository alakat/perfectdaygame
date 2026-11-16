---
id: TC-156
type: test
title: "Ambos jugadores despliegan y ven el despliegue rival solo al confirmar"
status: borrador
tags: [test, hu, happy-path, nivel-e2e, hito-H3, pendiente-implementacion]
relations:
  traces_to: [HU-028, REQ-034]
---

# TC-156 — Ambos jugadores despliegan y ven el despliegue rival solo al confirmar

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright con dos navegadores y proveedor OAuth falso)
- **Historia de usuario:** [[HU-028]] — Desplegar unidades por zonas
- **Requisitos:** [[REQ-034]]
- **Hito:** H3 — Alfa jugable (se implementa en la fase F3)
- **Datos de prueba:** Mapa 12×9 con dos zonas; ejércitos de 4 unidades.
- **Pasos:** Bruno coloca a mano, Ana usa automático; ambos confirman.
- **Resultado esperado:** Antes de confirmar ninguno ve las unidades rivales; después ambos ven las 8; capturas de los tres momentos.
- **Evidencia:** se guardará en `tests/evidence/<fecha>/TC-156/` (capturas Playwright (inicio, punto clave, fin), traza y log de consola).
- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía).
