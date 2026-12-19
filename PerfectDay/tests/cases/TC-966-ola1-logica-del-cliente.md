---
id: TC-966
type: test
title: "Lógica del cliente de la ola 1: parte de eventos, desglose de recompensa, derrota explicada, ayuda desde la configuración y experiencia final"
status: vigente
tags: [test, happy-path, camino-alternativo, camino-error, nivel-unitario, exp-ola1, senda, a-03, a-04, a-06, a-07, a-10, p-04]
relations:
  traces_to: [ESP-011, ESP-012]
  implemented_by: [apps/client/test/exp-ola1-senda.test.ts, apps/client/src/game/senda/parte.ts, apps/client/src/game/senda/tras.ts, apps/client/src/game/ayuda.ts, apps/client/src/game/senda/botin.ts, apps/client/src/ui/senda/Parte.tsx]
  related: [DEC-079, DEC-065, DEC-066, DEC-072, DEC-080, DEC-137]
---

# TC-966 — Lógica del cliente de la ola 1: parte de eventos, desglose de recompensa, derrota explicada, ayuda desde la configuración y experiencia final

- **Tipo:** camino feliz, alternativos y de error
- **Nivel:** unitario (Vitest)
- **Historia de usuario o requisito:** [[ESP-011]], [[ESP-012]]; mejoras A-03, A-04, A-06, A-07, A-10 y P-04 de la ola 1 de feedback al jugador.
- **Datos de prueba:** contexto empaquetado de La Senda (`sendaContext`), senda «guardia»; eventos fabricados para la batalla; configuraciones modificadas (7 tramos por franja, 22 UT por tramo, vigilia 33, 4 cicatrices).
- **Pasos:** generar el parte de una marcha, de un cruce de alba, de plazo y vigilia, del cofre con azar (las dos ramas), de una herida y de entrenar; recorrer `ramaDeAzar`; desglosar una recompensa y componer las líneas de «Tras la batalla»; explicar derrota, empate y batalla atascada; pedir los textos de ayuda con y sin configuración; componer la experiencia final con y sin ascenso.
- **Resultado esperado:** el parte lleva las líneas antes → después y su modo (breve o leer); el texto del nuevo día es exactamente «Nuevo día, los enemigos son más poderosos»; el desglose suma el total; la derrota dice ante quién y dónde; los textos de ayuda cambian con la configuración y sin ella no llevan cifras; la experiencia final sigue el formato «acumulada + ganada → total/umbral».
- **Evidencia:** salida de Vitest en `tests/results/unit.json`.
- **Cambio (DEC-137):** se borró «el plazo vencido y la vigilia iniciada son partes que hay que leer» y las líneas de plazo y vigilia de «Tras la batalla»; la ayuda ya no tiene «ui.tiempo.vigilia».
