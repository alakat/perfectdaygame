---
id: TC-901
type: test
title: "Victoria con subida de rango: «¡Ascenso!» visible y, tras el botín, la pantalla de ascenso"
status: vigente
tags: [test, happy-path, nivel-e2e, senda, exp-cartucho, victoria, experiencia, ascenso]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-experiencia.spec.ts, apps/client/src/ui/senda/Fases.tsx]
  related: [DEC-066, DEC-079, DEC-087, DEC-090]
---

# TC-901 — Victoria con subida de rango: «¡Ascenso!» visible y, tras el botín, la pantalla de ascenso

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]] §5.8 y §6.4 (ascenso); [[DEC-066]].
- **Datos de prueba:** Batalla ya terminada con victoria y sin caídas; antes de desplegar, cada unidad queda a 5 de Experiencia del umbral de su rango siguiente (`cercaDelAscenso(5)`), así que las que participan ascienden.
- **Pasos:** Retomar la batalla → «Continuar» → victoria → elegir una carta del botín que no pide unidad → «Continuar».
- **Resultado esperado:** Las unidades que alcanzan el umbral enseñan «¡Ascenso!» (y MVP si procede) sobre el `+N`, todo por encima del sprite; la barra llena y `acumulada/umbral`; tras el botín aparece la pantalla de ascenso de la primera.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-901/` (`victoria-ascenso.png`, `ascenso.png`).
