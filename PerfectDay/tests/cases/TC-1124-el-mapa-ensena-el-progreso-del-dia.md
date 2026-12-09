---
id: TC-1124
type: test
title: "El mapa enseña el progreso del día perfecto y lo explica"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, cabecera, a-18]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-senda-avisos.spec.ts, apps/client/src/ui/senda/DiaPerfecto.tsx, apps/client/src/ui/senda/Mapa.tsx]
  related: [DEC-112, DEC-078]
---

# TC-1124 — El mapa enseña el progreso del día perfecto y lo explica

- **Tipo:** camino feliz y alternativo (día perdido)
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** A-18.
- **Datos de prueba:** Día en curso con 1 batalla y 0 bajas; luego con más bajas de las permitidas.
- **Pasos:** Continuar → leer la placa del acto → pasar el ratón → reemplazar la senda y recargar.
- **Resultado esperado:** En la placa del acto del mapa, «Día perfecto: 1 de N batallas…» con data-estado en curso (o conseguido); al pasar el ratón, la explicación «Día perfecto» (qué es, para qué sirve, cómo cambia) con las cifras de la configuración; con demasiadas bajas, perdido (tachado). No va en la cabecera, que a 1 440 px ya va justa (DEC-084).
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1124/`; `okf/arte/exp-arte/o4-TC-1124-*.png`.
