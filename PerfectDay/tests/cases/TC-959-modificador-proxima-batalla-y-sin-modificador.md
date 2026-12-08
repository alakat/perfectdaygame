---
id: TC-959
type: test
title: "Chip «Próxima batalla: X» en la cabecera con un modificador fijado; sin modificador, ningún chip"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, a-06]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/comun.tsx]
  related: [DEC-079, DEC-084]
---

# TC-959 — Chip «Próxima batalla: X» en la cabecera con un modificador fijado; sin modificador, ningún chip

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-06 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda sin modificador sorteado en su primera batalla; la misma con `modificadorSiguiente: "barro"`.
- **Pasos:** con el modificador fijado: mirar la cabecera, pasar el ratón por el chip y abrir el detalle de la parada. Sin modificador: mirar cabecera, detalle y despliegue.
- **Resultado esperado:** la cabecera dice «Próxima batalla: Barro» y su tooltip da el efecto; el detalle de la parada enseña el chip. Sin modificador no hay chip en la cabecera ni en el detalle y el despliegue dice «Sin modificador de batalla».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-959/` y copia en `okf/arte/exp-arte/o1s-TC-959-*.png`.
