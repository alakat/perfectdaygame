---
id: HU-018
type: hu
title: "Calcular el coste en puntos con point-buy"
status: borrador
tags: [hu, contenido, hito-H4, iteracion-1]
relations:
  traces_to: [REQ-024]
  depends_on: [HU-014]
  related: [DEC-016, ESP-004]
---

# HU-018 — Calcular el coste en puntos con point-buy

```text
ID:           HU-018
Título:       Calcular el coste en puntos con point-buy
Actor:        Creador de unidades
Acción:       ve el coste en puntos de su unidad, con el coste mínimo derivado por
              point-buy
Beneficio:    que ninguna unidad sea barata y poderosa a la vez y los ejércitos
              estén equilibrados
Descripción:  El coste en puntos de una unidad es coste base × multiplicador del
              rango (1.0/1.2/1.6/1.8/2.0/2.5, en datos). Para las unidades de
              jugador el coste base mínimo se deriva de atributos, acciones y apoyo
              con una fórmula point-buy de datos, calibrada para que las 8 unidades
              originales queden dentro de ±15 % de su coste.
Escenario:    En el editor de unidades el jugador sube el ATQ y ve subir el coste
              mínimo en vivo.
Happy Path:   El coste mostrado en el cliente coincide con el calculado en el
              servidor para cualquier rango.
Errores:      Si el creador declara un coste base inferior al mínimo, el servidor lo
              rechaza con el mínimo calculado.
Criterios:    - Multiplicadores por rango en datos.
              - Coste base mínimo por point-buy; no se puede declarar uno inferior.
              - Cliente y servidor muestran el mismo coste.
              - Las 8 unidades originales quedan dentro de ±15 % de su coste
                original.
Dependencias: Mandatory: HU-014
              Weak: —
```

- **Hito:** H4 — Creación de unidades (fase F4 de [[ESP-003]])
- **Épica:** Contenido y creación de unidades
- **Requisitos:** [[REQ-024]]
- **Casos de test:** [[TC-135]] (camino feliz, unitario) · [[TC-136]] (camino de error, integracion)
- **Relacionado:** [[DEC-016]], [[ESP-004]]
