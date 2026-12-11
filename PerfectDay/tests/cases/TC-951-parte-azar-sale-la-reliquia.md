---
id: TC-951
type: test
title: "Opción con azar: el parte dice qué salió (la reliquia) y hay que leerlo"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, senda, a-03]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, packages/senda/src/effects.ts, packages/senda/src/types.ts, apps/client/src/game/senda/parte.ts, apps/client/src/ui/senda/Parte.tsx]
  related: [DEC-079, DEC-061, DEC-086]
---

# TC-951 — Opción con azar: el parte dice qué salió (la reliquia) y hay que leerlo

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-03 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda ante la encrucijada «El cofre sellado» con una semilla en la que abrirlo da la rama del 70 % (reliquia); se buscan semillas con `applyAction`.
- **Pasos:** pulsar «Abrir»; leer el parte; esperar 1,5 s; pulsar «Entendido».
- **Resultado esperado:** parte «El cofre sellado» en modo leer (role alertdialog, foco en «Entendido»): «La suerte decidió: salió «una reliquia al azar» (tenía un 70 % de probabilidad).» y «Reliquia obtenida: <nombre>»; no se cierra solo; al cerrarlo, la reliquia está en el guardado.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-951/` y copia en `okf/arte/exp-arte/o1s-TC-951-*.png`.
