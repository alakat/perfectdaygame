---
id: HU-051
type: hu
title: "Comprar una plaza de despliegue"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-080]
  depends_on: [HU-044]
  related: [HU-043, ESP-010, ESP-012]
---

# HU-051 — Comprar una plaza de despliegue

```text
ID:           HU-051
Título:       Comprar una plaza de despliegue
Actor:        Jugador
Acción:       compra una plaza de despliegue en un mercado o en un campamento y la
              ocupa con una unidad de su reserva
Beneficio:    decidir entre potenciar las unidades que tiene o llevar una más al
              combate
Descripción:  La compañía empieza con 3 plazas. El mercado y el campamento ofrecen
              siempre la siguiente plaza a su precio, junto a las mejoras de unidad.
              Una plaza comprada vale para toda la senda.
Escenario:    Ana llega al mercado del segundo acto con 95 provisiones, 3 plazas y 4
              unidades.
Happy Path:   Ana compra la cuarta plaza por 80; el contador pasa a 4 plazas y en la
              batalla siguiente puede desplegar a sus 4 unidades.
Errores:      Sin provisiones suficientes la compra se rechaza y muestra cuánto
              falta. Con 6 plazas no se ofrece ninguna más. Intentar desplegar más
              unidades que plazas se impide y explica el motivo.
Criterios:    - El precio de la siguiente plaza se ve siempre en mercado y
                campamento.
              - Tras la compra, el máximo de despliegue de la siguiente batalla sube
                en 1.
              - La plaza se conserva al guardar y continuar.
              - La plaza se conserva si muere la unidad que la ocupaba.
              - La pantalla de despliegue muestra plazas ocupadas y totales.
Dependencias: Mandatory: HU-044
              Weak: HU-043
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-080]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-043]], [[ESP-010]], [[ESP-012]]
