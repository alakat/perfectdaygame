---
id: TC-1155
type: test
title: "Enciclopedia: pestaña «La Senda» con las reglas e índice"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, enciclopedia, a-22]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-enciclopedia.spec.ts, apps/client/src/ui/Enciclopedia.tsx, apps/client/src/ui/senda/EnciclopediaSenda.tsx]
  related: [DEC-117, DEC-051, DEC-137]
---

# TC-1155 — Enciclopedia: pestaña «La Senda» con las reglas e índice

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720 y 960×640)
- **Historia de usuario o requisito:** A-22.
- **Datos de prueba:** `?modo=enciclopedia`; cifras leídas de `senda.json` por el test.
- **Pasos:** Abrir la pestaña «La Senda» → comprobar vigilia y reloj → pulsar «Puntuación» en el índice.
- **Resultado esperado:** La lista pasa a `data-seccion=senda`; los textos citan las cifras de la configuración; el índice destaca y enseña la entrada.
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1155/`; `okf/arte/exp-arte/o4-TC-1155-*.png`.
- **Cambio (DEC-137):** en la pestaña «La Senda» no hay entrada de vigilia; se comprueba la cura de los descansos.
