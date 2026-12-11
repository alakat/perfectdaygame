---
id: TC-1015
type: test
title: "Sin IA rival no hay intención ni parte: hot-seat y partida en línea"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola3, intencion-enemiga, d-5]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola3-feedback-combate.spec.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-045]
---

# TC-1015 — Sin IA rival no hay intención ni parte: hot-seat y partida en línea

- **Tipo:** alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** hot-seat (`?modo=hotseat&semilla=11`) y partida en línea con el servidor falso (`?falso=1`, rival de la máquina, mapa Colinas, despliegue automático).
- **Pasos:** terminar varias activaciones en hot-seat; entrar en línea y terminar varias activaciones.
- **Resultado esperado:** en ninguno de los dos hay fichas con intención ni marcas de amenaza; en hot-seat tampoco hay parte del turno rival.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA3/TC-1015/` y copia en `okf/arte/exp-arte/o3-TC-1015-*.png`.
