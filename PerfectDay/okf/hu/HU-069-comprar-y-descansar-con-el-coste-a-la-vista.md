---
id: HU-069
type: hu
title: "Comprar y descansar con el coste a la vista"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-098]
  depends_on: [HU-065]
  related: [HU-066, HU-067, ESP-011, ESP-012]
---

# HU-069 — Comprar y descansar con el coste a la vista

```text
ID:           HU-069
Título:       Comprar y descansar con el coste a la vista
Actor:        Jugador
Acción:       Compra en el mercado y elige descanso viendo precio, destinatario y
              tramos consumidos
Beneficio:    Gastar provisiones y tiempo sin sorpresas
Descripción:  El mercado agrupa los artículos por categoría con imagen y precio y
              lleva una cesta; el descanso enseña tramos, cura, precio y riesgo y
              marca en la cabecera cuándo acabaría.
Escenario:    La compañía llega herida a un mercado con pocas provisiones.
Happy Path:   El jugador mete una cura y una enseñanza en la cesta, ve el resto,
              paga; pasa por «Acampar hasta el alba», ve la franja marcada y los
              tramos de plazo que quedarían, y descansa.
Errores:      Si la cesta supera las provisiones no se puede pagar y se dice cuánto
              sobra; un descanso que vence el plazo lo avisa antes.
Criterios:    - Cada artículo muestra imagen, destinatario y precio
              - La cesta muestra total y resto
              - Cada descanso muestra tramos, cura, precio y riesgo
              - La cabecera marca el tramo o la franja de fin del descanso
Dependencias: Mandatory: HU-065
              Weak: HU-066, HU-067
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-098]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-066]], [[HU-067]], [[ESP-011]], [[ESP-012]]
