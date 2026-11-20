---
id: HU-067
type: hu
title: "Comprar plazas y desplegar"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-080, REQ-097]
  depends_on: [HU-043, HU-065]
  related: [HU-062, ESP-011, ESP-012]
---

# HU-067 — Comprar plazas y desplegar

```text
ID:           HU-067
Título:       Comprar plazas y desplegar
Actor:        Jugador
Acción:       Decide cuáles de sus unidades entran en la batalla según sus plazas,
              viendo qué rival le espera y lo que costaría una plaza más
Beneficio:    Elegir entre potenciar a las que tiene o añadir otra al combate
Descripción:  La pantalla previa a la batalla enseña el rival por asaltos, las
              plazas compradas y la siguiente con su precio, la compañía con quién
              entra y quién queda en reserva, y lo que se podría comprar en lugar de
              la plaza. Las plazas se compran en el mercado y en el campamento.
Escenario:    Batalla contra un rival más numeroso que las plazas disponibles.
Happy Path:   En el mercado, el jugador compara la plaza con una enseñanza y una
              cura y compra la plaza. Antes de la batalla ve que el rival trae dos
              asaltos de cuatro y seis unidades, mete a su cuarta unidad y empieza.
              Tras el primer asalto releva a la unidad caída con una de la reserva.
Errores:      Sin provisiones suficientes la compra no se ofrece y se dice cuánto
              falta; al intentar meter una unidad de más se avisa y se dice dónde se
              compra una plaza; una unidad caída en la parada no se puede relevar.
Criterios:    - Se ve el precio de la siguiente plaza y las provisiones antes y
                después
              - No se pueden desplegar más unidades que plazas
              - Las unidades en reserva indican que no ganarán Experiencia
              - Se muestra el coste de oportunidad de la plaza
Dependencias: Mandatory: HU-043, HU-065
              Weak: HU-062
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-080]], [[REQ-097]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-062]], [[ESP-011]], [[ESP-012]]
