---
id: TC-962
type: test
title: "La leyenda de la senda cita las cifras de la configuración efectiva"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-e2e, exp-ola1, senda, a-10]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [tests/e2e/exp-ola1-senda.spec.ts, apps/client/src/game/ayuda.ts, apps/client/src/ui/base/Ayuda.tsx, apps/client/src/ui/base/Leyenda.tsx]
  related: [DEC-065, DEC-078, DEC-079]
---

# TC-962 — La leyenda de la senda cita las cifras de la configuración efectiva

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-10 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda «guardia» por defecto; la misma con la reliquia de tiempo que cambia las UT por tramo («Reloj del coloso»).
- **Pasos:** abrir la leyenda de iconos desde la cabecera en las dos sendas.
- **Resultado esperado:** los textos de UT, tramo, vigilia y cicatriz son los de `ayudaDe(id, ctx)` con la configuración («Cada 15 UT de batalla gastan un tramo»); no aparecen «Cada 10 UT» ni «la tercera es la muerte»; con la reliquia, la ayuda cita las UT por tramo efectivas (`utPerStretch`).
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-962/` y copia en `okf/arte/exp-arte/o1s-TC-962-*.png`.
