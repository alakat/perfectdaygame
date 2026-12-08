---
id: TC-970
type: test
title: "Letal seguro: la barra del objetivo se vacía en sólido, lleva calavera y el bocadillo dice «Lo derriba»"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola1, combate, d-6, d-8]
relations:
  traces_to: [ESP-011, ESP-007]
  implemented_by: [tests/e2e/exp-ola1-combate.spec.ts, tests/e2e/combate-fixtures.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/ForecastPanel.tsx, apps/client/src/ui/combate/PanelUnidad.tsx]
  related: [DEC-095, DEC-079, DEC-086]
---

# TC-970 — Letal seguro: la barra del objetivo se vacía en sólido, lleva calavera y el bocadillo dice «Lo derriba»

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-007]]; mejoras D-6 y D-8 de la ola 1 de feedback al jugador.
- **Datos de prueba:** batalla de La Senda retomada con su registro (`escenario()` de `tests/e2e/combate-fixtures.ts`, compañía «El Círculo»: Mago, Asesino y Goliath), con posiciones, PV, orden de activación: el Asesino activo junto a un Acechador con 40 PV.
- **Pasos:** elegir «Daga envenenadora»; señalar al Acechador malherido; confirmar el golpe.
- **Resultado esperado:** sobre su barra del tablero, tramo sólido de 40 PV (todo lo que le queda), sin tramo rayado, y calavera; el bocadillo enseña la cifra normal con el icono de daño físico, «Quita entre A y B PV (lo normal: C–D)», «Lo derriba» y una frase «Daga envenenadora 3 + tu Fuerza… − su Resistencia…» de tres causas como mucho; no aparece «Acierto» ni «100 %»; la ventana de la unidad repite la previsión («pierde 40 PV» y calavera); todo cabe en 1280×720; al confirmar, el Acechador cae.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-970/` y copia en `okf/arte/exp-arte/o1c-TC-970-*.png`.
