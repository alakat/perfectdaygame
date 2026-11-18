---
id: TC-401
type: test
title: "Enciclopedia desde la portada: secciones, buscador y rejilla de alcance"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-2, enciclopedia]
relations:
  traces_to: [ESP-007]
  implemented_by: [tests/e2e/ola2-aprender.spec.ts]
  related: [DEC-051]
---

# TC-401 — Enciclopedia desde la portada: secciones, buscador y rejilla de alcance

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, servidor falso `?falso=1`)
- **Especificación:** [[ESP-007]] (Ola 2, carril F)
- **Datos de prueba:** catálogo vigente del servidor falso (8 unidades originales y la de Carla).
- **Pasos:** abrir la portada; pulsar «Enciclopedia»; recorrer las seis pestañas; buscar «canon»; hacer clic en una casilla de la rejilla del Cañón; volver a la portada.
- **Resultado esperado:** la pantalla usa el catálogo vigente; las pestañas muestran 9 unidades, 3 hechizos, 3 apoyos, 2 estados y 3 terrenos; el Arquero tiene clase, coste 18, MOV 4, sprite y autor PerfectDay; «canon» deja solo el Cañón en la sección Armas con su rejilla de alcance (4 casillas) y, al elegir objetivo, su área; el botón de volver lleva a la portada.
- **Evidencia:** `tests/evidence/<fecha>/TC-401/` (capturas).
