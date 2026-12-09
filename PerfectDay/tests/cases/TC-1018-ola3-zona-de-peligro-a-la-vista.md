---
id: TC-1018
type: test
title: "Zona de peligro a la vista: quién llega, cuándo y cuánto"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-ola3, zona-de-peligro, a-09]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/ola3-feedback-combate.spec.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/game/peligro.ts, apps/client/src/ui/combate/Bocadillo.tsx, apps/client/src/ui/combate/ola3-combate.css]
  related: [DEC-042, DEC-092, DEC-095]
---

# TC-1018 — Zona de peligro a la vista: quién llega, cuándo y cuánto

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** [[ESP-011]] (interfaz de combate); ola 3 del análisis de feedback (`okf/plan/ANALISIS-feedback-y-dano.md`: D-5, A-01, A-02, A-09).
- **Datos de prueba:** la escena de TC-1014; cifras esperadas de `threatsWithDamage`.
- **Pasos:** pulsar «Peligro (P)»; señalar la casilla del Asesino; señalar una casilla libre amenazada a su alcance; estrechar la ventana; pulsar P.
- **Resultado esperado:** el botón está a la vista bajo «Ajustes»; con la zona encendida, el detalle dice «Peligro para <Asesino>» y una fila por rival en orden de actuación («actúa 1.º (en N UT)») con la cifra del núcleo; en una casilla libre el daño es para el Asesino si se moviera allí; en ancho estrecho sigue a la vista; P la apaga y el detalle desaparece.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA3/TC-1018/` y copia en `okf/arte/exp-arte/o3-TC-1018-*.png`.
