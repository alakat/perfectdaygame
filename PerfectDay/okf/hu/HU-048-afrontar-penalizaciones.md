---
id: HU-048
type: hu
title: "Afrontar penalizaciones"
status: borrador
tags: [hu, unjugador, hito-S, iteracion-2]
relations:
  traces_to: [REQ-075]
  depends_on: [HU-045]
  related: [HU-044, ESP-008, ESP-009]
---

# HU-048 — Afrontar penalizaciones

```text
ID:           HU-048
Título:       Afrontar penalizaciones
Actor:        Jugador
Acción:       recibe aflicciones, maldiciones y malos encuentros, y decide cómo
              evitarlos, sobrellevarlos o quitarlos
Beneficio:    que el riesgo tenga consecuencias que se puedan gestionar y no decida
              la senda por pura mala suerte
Descripción:  Marchar de noche y acampar al raso pueden provocar un mal encuentro,
              que deja elegir entre dos males. Una aflicción penaliza a una unidad
              durante unas batallas; una maldición penaliza a toda la compañía hasta
              que se quita.
Escenario:    Ana marcha de noche, le sale «Fiebres del pantano» y prefiere pagar 6
              provisiones antes que dejar con fiebre a una unidad.
Happy Path:   El riesgo se muestra en porcentaje antes de marchar o acampar; el mal
              encuentro ofrece dos opciones con su efecto; la penalización aparece
              en la ficha de la unidad o en la lista de reliquias, con lo que le
              queda y cómo quitarla.
Errores:      Si una opción no se puede pagar aparece desactivada con su motivo y
              siempre queda al menos una opción elegible.
Criterios:    - Marchar de noche tiene un 20 % de mal encuentro y acampar al raso un
                25 %.
              - No hay más de 2 malos encuentros no elegidos por acto.
              - Una aflicción se pasa tras las batallas ganadas que indica y se
                puede quitar por 8 provisiones.
              - Una maldición dura hasta quitarla: 20 provisiones, vencer a un jefe
                o «La ermita».
              - Ninguna penalización mata, deja cicatriz ni baja un atributo de 1.
Dependencias: Mandatory: HU-045
              Weak: HU-044
```

- **Hito:** S — La Senda (fase R1 a R3 de [[ESP-009]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-075]]
- **Casos de test:** TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7
- **Relacionado:** [[HU-044]], [[ESP-008]], [[ESP-009]]
