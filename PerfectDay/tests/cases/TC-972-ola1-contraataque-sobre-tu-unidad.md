---
id: TC-972
type: test
title: "Contraataque: la barra de tu unidad enseña la respuesta prevista y el desglose completo es opcional"
status: vigente
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, combate, d-6, d-8]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/ForecastPanel.tsx, apps/client/src/game/prevision.ts]
  related: [DEC-095, DEC-079, DEC-048]
---

# TC-972 — Contraataque: la barra de tu unidad enseña la respuesta prevista y el desglose completo es opcional

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejoras D-6 y D-8 de la ola 1 de feedback al jugador.
- **Datos de prueba:** práctica con semilla 7 y ejércitos de Soldados (contraatacan con la espada), jugada con «Jugada de la IA» hasta tener un rival al alcance.
- **Pasos:** elegir «Espada»; señalar al rival; pulsar D dos veces; apartar el ratón.
- **Resultado esperado:** hay dos barras con previsión: la del objetivo y la de tu unidad, marcada como contraataque; el bocadillo dice «(Si sobrevive,) te responde con Espada: quita…» y «Te deja en X–Y PV», «Puede derribarte» o «Te derriba»; la tecla D enseña y quita el desglose completo («Fuerza del golpe…»); sin señalar casilla, la ventana de tu unidad enseña «pierde N PV».
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-972/` y copia en `okf/arte/exp-arte/o1c-TC-972-*.png`.
