---
id: TC-630
type: test
title: "Una marcha que empieza de noche avisa con su riesgo y pide confirmación; descanso sin provisiones"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-049, HU-069, ESP-012]
  implemented_by: [tests/e2e/v2-senda-mapa.spec.ts]
  related: [DEC-065]
---

# TC-630 — Una marcha que empieza de noche avisa con su riesgo y pide confirmación; descanso sin provisiones

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-049]], [[HU-069]]
- **Datos de prueba:** `deNoche(nueva())` con la primera parada convertida en batalla y 0 provisiones.
- **Pasos:** pulsar la parada; cancelar; abrir «Descansar»; volver; pulsar la parada y confirmar.
- **Resultado esperado:** el mapa enseña el riesgo; pulsar la parada abre el aviso con el porcentaje de `arrivals()[i].riesgo` y no marcha hasta confirmar (cancelar deja el reloj igual); el descanso de pago dice que no cura y cuánto haría falta; al confirmar, la senda sale del mapa y el reloj avanza.
- **Evidencia:** `tests/evidence/<fecha>/TC-630/`: `NN-aviso-de-marcha-nocturna.png`, `NN-descanso-sin-provisiones.png`, `NN-marcha-confirmada.png`.
