---
id: TC-910
type: test
title: "Pantalla de título con senda guardada: escena, logotipo en el estandarte y seis placas"
status: vigente
tags: [test, happy-path, nivel-e2e, exp-cartucho, portada, titulo]
relations:
  traces_to: [ESP-011]
  implemented_by: [tests/e2e/exp-cartucho-titulo.spec.ts, apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  related: [DEC-094, DEC-091, DEC-086]
---

# TC-910 — Pantalla de título con senda guardada: escena, logotipo en el estandarte y seis placas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, 1600×900)
- **Historia de usuario o requisito:** [[ESP-011]]; pantalla de título «mesa de guerra» de [[DEC-094]].
- **Datos de prueba:** Senda en curso inyectada (`marchar(nueva())`, muerte permanente); assets promovidos con `escena-titulo-mesa`.
- **Pasos:** Abrir `/` → comprobar escena, logotipo, placas y foco → pasar el ratón por ESCARAMUZA → pulsar CONTINUAR.
- **Resultado esperado:** Escena `escena-titulo-mesa` a pantalla completa; logotipo PNG sobre el estandarte (33-50 % del ancho) sin solaparse con el menú; las seis placas en orden sobre la madera (x < 540 de la imagen); CONTINUAR seleccionada y con el foco, con el sello del modo; sin lema, cinta, iconos ni ventanas laterales; el ratón selecciona; CONTINUAR entra en la senda guardada.
- **Evidencia:** `tests/evidence/<fecha>/EXP-ARTE/TC-910/01-portada-titulo.png`; `tests/evidence/<fecha>/EXP-ARTE/TC-910/02-hover-escaramuza.png`. Copia para revisión: `okf/arte/exp-arte/t-TC-910-01-portada-titulo.png`; `okf/arte/exp-arte/t-TC-910-02-hover-escaramuza.png`.
