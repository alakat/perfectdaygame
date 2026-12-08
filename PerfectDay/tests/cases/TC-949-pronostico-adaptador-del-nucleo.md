---
id: TC-949
type: test
title: "El pronóstico del cliente es un adaptador fino de la previsión del núcleo"
status: vigente
tags: [test, happy-path, camino-alternativo, nivel-unitario, ola-1, prevision, dano]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/prevision-nucleo.test.ts, apps/client/test/ola2-pronostico.test.ts, apps/client/src/game/forecast.ts]
  related: [DEC-095, DEC-048, DEC-079]
---

# TC-949 — El pronóstico del cliente es un adaptador fino de la previsión del núcleo

- **Tipo:** camino feliz y alternativos
- **Nivel:** unitario (Vitest, función pura)
- **Historia de usuario o requisito:** [[ESP-007]], [[HU-033]]; propuesta D-4 (previsión de golpes en el núcleo, DEC-095).
- **Datos de prueba:** duelos preparados con el catálogo real (semilla 7): soldado contra lancero con espada, mago con proyectil mágico, sanador con cura sobre un aliado herido, goliat con hacha y soldado contra soldado con una aliada adyacente.
- **Pasos:** calcular `combatForecast` y `previewStrike` de la misma acción y comparar campo a campo; leer los imports de `forecast.ts`; ejecutar además TC-380..386.
- **Resultado esperado:** rango, PV restantes, daño esperado, probabilidades de muerte, crítico y contraataque del panel son los de `previewStrike` (sin condicionar: se multiplican por la probabilidad de que el efecto ocurra); [alternativo] el fallo del hechizo cuenta como «no le pasa nada» (mínimo 0), la cura no mata y el ataque preparado sigue anunciando su UT sin daño inmediato; un arma pedida como hechizo no se pronostica. `forecast.ts` solo importa de rules-core `previewStrike`, `unitAt` y tipos: no resuelve el motor ni tiene fórmulas. Los casos TC-380..386 siguen pasando sin cambios.
- **Evidencia:** `tests/evidence/<fecha>/TC-949/` (JSON) y salida de Vitest en `tests/results/unit.json`.
