---
id: HU-021
type: hu
title: "Enviar intenciones al servidor autoritativo"
status: borrador
tags: [hu, multijugador, hito-H2, iteracion-1]
relations:
  traces_to: [REQ-030, REQ-035]
  depends_on: [HU-001, HU-003, HU-004, HU-005]
  related: [DEC-003, DEC-004, ESP-002]
---

# HU-021 — Enviar intenciones al servidor autoritativo

```text
ID:           HU-021
Título:       Enviar intenciones al servidor autoritativo
Actor:        Jugador
Acción:       envía intenciones (mover, atacar, esperar, terminar) que el servidor
              autoritativo valida y convierte en eventos de dominio
Beneficio:    jugar online sin que un cliente modificado pueda hacer trampas
Descripción:  Los clientes solo envían intenciones por WebSocket con mensajes
              tipados y validados por esquema (versión de protocolo, matchId, seq,
              type, payload con IDs). El servidor valida turno, propiedad, alcance,
              coste y estado, procesa cada sala en serie y difunde los eventos de
              dominio a ambos clientes.
Escenario:    Dos navegadores juegan una partida 1v1 con 2 unidades fijas por bando
              (vertical slice).
Happy Path:   Cada intención válida produce eventos de dominio que reciben los dos
              clientes con su número de secuencia; los mensajes duplicados se
              ignoran.
Errores:      Una intención inválida (turno ajeno, unidad rival, fuera de alcance)
              se rechaza con Rejected{code} sin alterar el estado. Un mensaje
              malformado o de versión incompatible se rechaza sin afectar a la sala.
Criterios:    - Toda intención se valida en el servidor (turno, propiedad, alcance,
                coste, estado).
              - Rechazo con código de error sin cambios de estado.
              - Procesamiento serie y atómico por sala.
              - Mensajes con versión, matchId y seq; solo IDs, nunca objetos
                serializados.
              - Versión incompatible o mensaje malformado rechazado sin afectar a la
                sala.
Dependencias: Mandatory: HU-001, HU-003, HU-004, HU-005
              Weak: —
```

- **Hito:** H2 — Vertical slice (fase F2 de [[ESP-003]])
- **Épica:** Multijugador
- **Requisitos:** [[REQ-030]], [[REQ-035]]
- **Casos de test:** [[TC-141]] (camino feliz, e2e) · [[TC-142]] (camino de error, integracion) · [[TC-143]] (camino de error, integracion)
- **Relacionado:** [[DEC-003]], [[DEC-004]], [[ESP-002]]
