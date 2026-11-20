---
id: HU-044
type: hu
title: "Hacer crecer la compañía"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-043]
  related: [HU-018, ESP-008, ESP-009, ESP-010]
---

# HU-044 — Hacer crecer la compañía

```text
ID:           HU-044
Título:       Hacer crecer la compañía
Actor:        Jugador
Acción:       elige botín, asciende unidades, recluta, compra plazas de despliegue,
              reliquias y enseñanzas, y acepta o rechaza pactos
Beneficio:    construir una compañía propia a lo largo de la senda
Descripción:  Tras cada batalla se elige 1 de 3 botines. Al alcanzar la experiencia
              de un rango, el jugador reparte los puntos eligiendo entre 2 atributos
              por punto. En el mercado gasta provisiones en reclutas, plazas,
              reliquias, enseñanzas y curas.
Escenario:    Ana asciende a su soldado a rango 2 y le enseña el apoyo «Muro de
              escudos».
Happy Path:   Los cambios se aplican a la unidad y se ven en su ficha y en la
              batalla siguiente.
Errores:      No se puede comprar sin provisiones suficientes, reclutar con la
              compañía llena ni enseñar una quinta acción; cada caso explica el
              motivo.
Criterios:    - Cada punto de ascenso ofrece 2 atributos distintos según la clase de
                unidad.
              - La pantalla de ascenso muestra la unidad completa y cómo cambia cada
                arma, hechizo y apoyo con el atributo que se elija.
              - Una enseñanza se usa en la batalla siguiente.
              - El precio de reclutar es el coste en puntos de la unidad.
              - La interfaz dice «experiencia», no «galones».
Dependencias: Mandatory: HU-043
              Weak: HU-018
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-018]], [[ESP-008]], [[ESP-009]], [[ESP-010]]
