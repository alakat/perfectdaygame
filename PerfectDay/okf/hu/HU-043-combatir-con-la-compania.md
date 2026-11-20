---
id: HU-043
type: hu
title: "Combatir con la compañía"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-042, HU-031]
  related: [HU-028, ESP-008, ESP-009, ESP-010]
---

# HU-043 — Combatir con la compañía

```text
ID:           HU-043
Título:       Combatir con la compañía
Actor:        Jugador
Acción:       despliega tantas unidades como plazas de despliegue tiene y libra la
              batalla de la parada
Beneficio:    que cada batalla cuente para la siguiente
Descripción:  La batalla usa el núcleo de reglas sin cambios. Las unidades entran
              con sus atributos, heridas y ajustes de luz; al ganar se aplican
              muertes (o caídas y cicatrices sin muerte permanente), experiencia a
              quien participó, tramos gastados y provisiones; al perder termina la
              senda.
Escenario:    Ana juega con muerte permanente, despliega 3 unidades en sus 3 plazas,
              gana en 38 UT y pierde a su lancero.
Happy Path:   El lancero muere y deja la compañía, las que participaron ganan
              experiencia, el reloj avanza 3 tramos y se ofrece el botín.
Errores:      Si la compañía pierde, se muestra el fin de la senda con su crónica.
              Si se cierra el navegador a mitad de batalla, al volver se retoma en
              el mismo punto. Sin muerte permanente, el lancero vuelve con el 25 %
              de sus PV y, si entró malherido, con una cicatriz.
Criterios:    - Los PV iniciales de cada unidad son los que tenía al acabar la
                batalla anterior.
              - No se pueden desplegar más unidades que plazas de despliegue.
              - Con muerte permanente, la unidad que cae deja la compañía.
              - Sin muerte permanente, una unidad que cae habiendo empezado
                malherida recibe una cicatriz, y con 2 cicatrices muere.
              - Una batalla de 38 UT con reloj.utPorTramo 10 gasta 3 tramos.
Dependencias: Mandatory: HU-042, HU-031
              Weak: HU-028
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-028]], [[ESP-008]], [[ESP-009]], [[ESP-010]]
