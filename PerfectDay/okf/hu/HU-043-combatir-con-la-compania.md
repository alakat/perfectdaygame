---
id: HU-043
type: hu
title: "Combatir con la compañía"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-042, HU-031]
  related: [HU-028, ESP-008, ESP-009]
---

# HU-043 — Combatir con la compañía

```text
ID:           HU-043
Título:       Combatir con la compañía
Actor:        Jugador
Acción:       despliega hasta 5 unidades de su compañía y libra la batalla de la
              parada
Beneficio:    que cada batalla cuente para la siguiente
Descripción:  La batalla usa el núcleo de reglas sin cambios. Las unidades entran
              con sus atributos, heridas y ajustes de luz; al ganar se aplican
              caídas, cicatrices, galones, tiempo gastado y provisiones; al perder
              termina la senda.
Escenario:    Ana despliega 3 unidades, gana en 52 UT y pierde a su lancero, que
              estaba sano.
Happy Path:   El lancero vuelve con el 25 % de sus PV y sin cicatriz, las
              desplegadas ganan galones, la hora avanza 52 minutos y se ofrece el
              botín.
Errores:      Si la compañía pierde, se muestra el fin de la senda con su crónica.
              Si se cierra el navegador a mitad de batalla, al volver se retoma en
              el mismo punto.
Criterios:    - Los PV iniciales de cada unidad son los que tenía al acabar la
                batalla anterior.
              - Una unidad que cae habiendo empezado malherida recibe una cicatriz.
              - Una unidad con 2 cicatrices que recibe otra muere.
              - El reloj de la senda avanza exactamente el reloj de partida final.
Dependencias: Mandatory: HU-042, HU-031
              Weak: HU-028
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-028]], [[ESP-008]], [[ESP-009]]
