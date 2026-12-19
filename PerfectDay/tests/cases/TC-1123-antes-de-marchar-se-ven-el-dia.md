---
id: TC-1123
type: test
title: "Antes de marchar se ven el día que se cierra y quién llega con menos"
status: vigente
tags: [test, happy-path, nivel-e2e, ola4, senda, mapa, a-17]
relations:
  traces_to: [ANALISIS-FEEDBACK-DANO]
  implemented_by: [tests/e2e/ola4-senda-avisos.spec.ts, apps/client/src/ui/senda/AvisosMarcha.tsx, apps/client/src/ui/senda/Mapa.tsx]
  related: [DEC-112, DEC-137]
---

# TC-1123 — Antes de marchar se ven el día que se cierra y quién llega con menos

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** A-17 (patrones «nada importante en un desplegable cerrado» y «avisos anclados»).
- **Datos de prueba:** Senda al final del día 1 con el día perfecto conseguido; senda de noche sin acampar.
- **Pasos:** Continuar → abrir la primera parada elegible → mirar el detalle (sin abrir el desplegable).
- **Resultado esperado:** Aviso del cierre del día 1 como perfecto con sus provisiones; de noche, aviso de vigilia y/o lista de unidades que llegan con atributos de menos; todo visible junto a «Marchar».
- **Evidencia:** `tests/evidence/<fecha>/OLA4/TC-1123/`; `okf/arte/exp-arte/o4-TC-1123-*.png`.
- **Cambio (DEC-137):** sin aviso de vigilia: de noche se comprueban las penalizaciones de luz y que no hay aviso de vigilia.
