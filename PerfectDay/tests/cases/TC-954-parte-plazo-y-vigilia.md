---
id: TC-954
type: test
title: "Una marcha que vence el plazo y empieza la vigilia lo avisa en un parte que hay que leer"
status: obsoleto
tags: [test, camino-alternativo, nivel-e2e, exp-ola1, senda, a-03]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: []
  related: [DEC-065, DEC-079, DEC-137]
---

# TC-954 — Una marcha que vence el plazo y empieza la vigilia lo avisa en un parte que hay que leer

- **Tipo:** camino alternativo
- **Nivel:** E2E (Playwright, 1280×720)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejora A-03 de la ola 1 de feedback al jugador.
- **Datos de prueba:** senda con el reloj en el plazo (`reloj.plazo`) y la última acampada `vigilia.tramos` tramos atrás; primera parada convertida en campamento.
- **Pasos:** marchar; leer el parte.
- **Resultado esperado:** parte en modo leer con «Plazo vencido: desde ahora los rivales traen refuerzos…» (tono malo) y «Empieza la vigilia: la compañía lleva más de N tramos sin acampar…»; la cabecera enseña la vigilia y el plazo vencido.
- **Evidencia:** capturas en `tests/evidence/<fecha>/EXP-OLA1/TC-954/` y copia en `okf/arte/exp-arte/o1s-TC-954-*.png`.

Retirado por DEC-137. El parte ya no avisa de plazo ni de vigilia y el test se borró; ver [[TC-1424]].
