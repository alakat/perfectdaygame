---
id: TC-974
type: test
title: "Cada arma o hechizo enseña su daño, físico o mágico, contra el objetivo señalado o de referencia"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-e2e, exp-ola1, combate, d-8]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/ui/ActionPanel.tsx, apps/client/src/ui/combate/acciones.ts, apps/client/src/ui/combate/PanelUnidad.tsx]
  related: [DEC-095, DEC-079, DEC-077]
---

# TC-974 — Cada arma o hechizo enseña su daño, físico o mágico, contra el objetivo señalado o de referencia

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejora D-8 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: el Asesino activo junto a dos Acechadores y el Mago a tiro.
- **Pasos:** leer el menú de acciones sin señalar nada; señalar un rival; terminar la activación; elegir «Proyectil mágico» y señalar al rival.
- **Resultado esperado:** el menú no dice «fuerza N»; la daga enseña su daño normal con el icono de daño físico y «vs Acechador», marcado como referencia; al señalar un rival pasa a ser contra él; la ventana del rival da el daño de sus armas contra tu unidad activa; el hechizo lleva el icono de daño mágico y su pronóstico sí enseña «El hechizo puede fallar (10 %)», sin tramo seguro en la barra.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-974/` y copia en `okf/arte/exp-arte/o1c-TC-974-*.png`.
