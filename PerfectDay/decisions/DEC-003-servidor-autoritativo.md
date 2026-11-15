---
id: DEC-003
type: decision
title: "Servidor autoritativo y un jugador como caso particular"
status: vigente
tags: [decision, multijugador, arquitectura, nivel-alta]
relations:
  traces_to: [REQ-030, REQ-040, REQ-023]
  related: [DEC-004, DEC-008, DEC-009]
---

# DEC-003 — Servidor autoritativo y un jugador como caso particular

```text
ID:            DEC-003
Fecha:         2026-11-07
Nivel:         alta
Título:        Servidor autoritativo y un jugador como caso particular
Decisión:      Un servidor dedicado ejecuta el núcleo de reglas y valida toda
               intención; los clientes no deciden nada. La partida contra IA usa el
               mismo servidor y protocolo, con la IA como un cliente más que envía
               intenciones.
Razón:         El original era P2P con el jugador anfitrión como 'servidor' que
               confiaba en movimientos, costes y tiradas del rival, y con dos rutas
               de código (multijugador / un jugador). El multijugador es obligatorio
               en la iteración 1: hacer del modo un jugador un caso del multijugador
               elimina la duplicación y obliga a que el protocolo sea completo desde
               el principio.
Trazabilidad:  Especificación: okf/plan/ESP-002
               Requisitos/HU: REQ-030, REQ-040, REQ-023
               Código: (futuro) apps/server
Relacionadas:  [[DEC-004]], [[DEC-008]], [[DEC-009]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
