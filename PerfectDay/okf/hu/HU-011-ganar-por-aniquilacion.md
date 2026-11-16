---
id: HU-011
type: hu
title: "Ganar la partida por aniquilación"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-011]
  depends_on: [HU-005]
  related: [HU-009, ANA-008]
---

# HU-011 — Ganar la partida por aniquilación

```text
ID:           HU-011
Título:       Ganar la partida por aniquilación
Actor:        Jugador
Acción:       elimina todas las unidades del rival
Beneficio:    ganar la partida y que ambos jugadores lo sepan sin ambigüedad
Descripción:  Una unidad muere cuando su daño acumulado alcanza su VIT. Tras cada
              suceso se comprueba la condición de victoria de la partida; la de
              serie es la aniquilación. Al cumplirse, el servidor emite
              PartidaTerminada con ganador y motivo a todos los clientes. El esquema
              admite nuevas condiciones de victoria por datos.
Escenario:    La última unidad rival muere por un ataque o por un tick de veneno y
              la partida termina.
Happy Path:   UnidadMuerta seguido de PartidaTerminada{ganador, motivo:
              aniquilación} enviado a todos los clientes.
Errores:      Si la última muerte ocurre en un tick de estado o en un contraataque,
              la partida termina igual; tras PartidaTerminada se rechaza cualquier
              intención con código PARTIDA_TERMINADA.
Criterios:    - Aniquilación comprobada tras cada suceso.
              - PartidaTerminada llega a TODOS los clientes con ganador y motivo.
              - Una condición de victoria nueva se añade por datos sin cambiar el
                protocolo.
Dependencias: Mandatory: HU-005
              Weak: HU-009
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-011]]
- **Casos de test:** [[TC-121]] (camino feliz, unitario) · [[TC-122]] (camino de error, integracion)
- **Relacionado:** [[HU-009]], [[ANA-008]]
