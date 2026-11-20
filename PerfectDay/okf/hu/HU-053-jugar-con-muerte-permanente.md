---
id: HU-053
type: hu
title: "Jugar con muerte permanente"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-081]
  depends_on: [HU-041, HU-043]
  related: [HU-046, HU-051, ESP-010, ESP-012]
---

# HU-053 — Jugar con muerte permanente

```text
ID:           HU-053
Título:       Jugar con muerte permanente
Actor:        Jugador
Acción:       empieza una senda con la muerte permanente activada (o la desactiva) y
              afronta cada batalla sabiendo que la unidad que cae no vuelve
Beneficio:    que cada despliegue sea una decisión con peso y que perder a una
              unidad cuente
Descripción:  Al elegir compañía, el jugador ve el selector «Muerte permanente»,
              activado. Con él, la unidad que cae en una batalla ganada muere: sale
              de la compañía y queda en la crónica con su epitafio; su plaza de
              despliegue se conserva y la ocupa otra unidad. Sin él, las unidades
              caen y vuelven con heridas y cicatrices. Perder una batalla termina la
              senda en los dos modos.
Escenario:    Ana juega con muerte permanente, tiene 3 plazas y 4 unidades, y pierde
              a su lancero al ganar una batalla contra una horda.
Happy Path:   Tras la batalla se muestra «Fermín ha muerto» con su epitafio; la
              compañía pasa a 3 unidades, las 3 plazas siguen ahí y en la siguiente
              batalla Ana despliega a la unidad que tenía en la reserva. En el
              campamento recluta un relevo.
Errores:      Si Ana pierde la batalla, la senda termina con su crónica. Si tiene
              menos unidades vivas que plazas, la pantalla de despliegue enseña las
              plazas vacías y deja empezar. Sin muerte permanente, el lancero habría
              vuelto con el 25 % de sus PV. El modo no se puede cambiar con la senda
              empezada.
Criterios:    - El selector de muerte permanente está en el inicio de la senda y
                viene activado.
              - Con muerte permanente, la unidad que cae en una batalla ganada deja
                la compañía.
              - La plaza de la unidad muerta se conserva.
              - El modo se ve en la cabecera, antes de cada batalla, en el fin, en
                la crónica y en el texto para compartir.
              - Perder una batalla termina la senda en los dos modos.
Dependencias: Mandatory: HU-041, HU-043
              Weak: HU-046, HU-051
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-081]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-046]], [[HU-051]], [[ESP-010]], [[ESP-012]]
