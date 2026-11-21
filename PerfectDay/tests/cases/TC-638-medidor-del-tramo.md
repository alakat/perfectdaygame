---
id: TC-638
type: test
title: "El medidor del tramo avanza con las UT y el contador sube al llenarse; el marco toma el color de la franja"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, ESP-012]
  implemented_by: [tests/e2e/v2-senda-tras.spec.ts]
  related: [DEC-065, DEC-077]
---

# TC-638 — El medidor del tramo avanza con las UT y el contador sube al llenarse; el marco toma el color de la franja

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]]
- **Datos de prueba:** primera batalla con el rival sorteado, en el ocaso del día 1; `utPerStretch` y `battleStretches` del núcleo.
- **Pasos:** desplegar; marcar «IA juega por mí»; esperar a que pasen UT y a que el contador suba; esperar al fin.
- **Resultado esperado:** el medidor lleva `utPerStretch` UT por tramo; el filete del marco es `var(--pd-ocaso)`; las UT suben; el contador de tramos sube al llenarse la barra y vale `battleStretches(UT)`; el resto de la barra es `UT mod utPerStretch`.
- **Evidencia:** `tests/evidence/<fecha>/TC-638/`: `NN-medidor-al-empezar.png`, `NN-medidor-avanzando.png`, `NN-contador-subido.png`, `NN-medidor-al-terminar.png`.
