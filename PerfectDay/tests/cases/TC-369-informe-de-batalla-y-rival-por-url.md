---
id: TC-369
type: test
title: "Práctica con rival elegido e informe de batalla al terminar"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, ola-1, informe-de-batalla, ia]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola1-reto.spec.ts]
  related: [DEC-044, DEC-045]
---

# TC-369 — Informe de batalla y rival por URL

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, partida local)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** práctica con semilla 11 y `rival=cazadora`; después `rival=inventado`.
- **Pasos:** abrir la práctica contra la cazadora; activar «IA juega por mí» hasta el fin; volver al inicio; abrir la práctica con un perfil desconocido.
- **Resultado esperado:** se muestra el rival «La Cazadora»; al terminar hay informe de batalla con las 10 unidades, las cinco columnas, una unidad más valiosa por bando y daño infligido total no mayor que el recibido; no aparece el resultado del reto; con un perfil desconocido la partida empieza contra la IA de siempre y sin cartel de rival.
- **Evidencia:** `tests/evidence/<fecha>/TC-369/` (capturas).
