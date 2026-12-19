---
id: TC-1423
type: test
title: "La cabecera de la senda no enseña plazo ni vela"
status: vigente
tags: [test, happy-path, error-path, nivel-e2e, senda, plan-015a]
relations:
  traces_to: [DEC-137, DEC-149, ESP-015]
  implemented_by: [tests/e2e/v2-senda-cabecera.spec.ts, apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda.css]
  depends_on: [DS-OLA7]
---

# TC-1423 — La cabecera de la senda no enseña plazo ni vela

- **Tipo:** camino feliz y alternativo
- **Nivel:** E2E (Playwright)
- **Requisito:** [[DEC-137]], [[DEC-149]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda nueva con la semilla 1 y la compañía «guardia», empezada desde la interfaz (`?modo=senda&semilla=1&anim=0&ia=0`). Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real). Alternativo: senda inyectada en el último tramo del día (`enTramo("dia", tramosPorFranja)`), con una parada elegible que se alcanza en otra franja.
- **Pasos:** «Nueva senda»; elegir «guardia» y «Empezar»; leer la cabecera. Alternativo: con anchos de 375, 768 y 1280 px, pasar el ratón por la parada para que la cabecera escriba «Acabarías en …».
- **Resultado esperado:** la cabecera se ve con el dial de franja (`reloj-tramos`, franja «alba») y el día 1 (`senda-reloj`, `data-dia=1`); no existen `[data-testid=senda-plazo]`, `senda-despierto`, `senda-vigilia` ni `senda-vigilia-cerca`; la cabecera no contiene «plazo», «vigilia» ni «sin acampar». Alternativo: en los tres anchos, «Acabarías en …» se ve, no se cruza con ningún elemento pulsable visible (botones, enlaces, `[role=button]`, `[tabindex]`), no se sale de la pantalla y la cabecera no cambia de alto al previsualizar (en pantallas de hasta 1000 px el reloj reserva una línea fina para el texto, [[DEC-149]]).
- **Evidencia:** `tests/evidence/<fecha>/TC-1423/` (`NN-cabecera-sin-plazo-ni-vela.png`, `NN-ancho-375-hover-ruta.png`, `NN-ancho-768-hover-ruta.png`, `NN-ancho-1280-hover-ruta.png`).
