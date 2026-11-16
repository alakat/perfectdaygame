---
id: DEC-029
type: decision
title: "Colyseus confirmado como servidor de partidas"
status: vigente
tags: [decision, tecnologia, multijugador, nivel-alta]
relations:
  traces_to: [REQ-030, REQ-035, REQ-036]
  related: [DEC-002, DEC-003, DEC-004, DEC-009]
---

# DEC-029 — Colyseus confirmado como servidor de partidas

```text
ID:            DEC-029
Fecha:         2026-11-16
Nivel:         alta
Título:        Colyseus confirmado como servidor de partidas
Decisión:      Tras el spike T2.0 se confirma Colyseus (DEC-002) con versiones
               exactas @colyseus/core 0.18.28, @colyseus/ws-transport 0.18.5,
               @colyseus/schema 5.0.48 y @colyseus/sdk 0.18.10 (no el metapaquete
               colyseus ni colyseus.js). Condiciones: los eventos de dominio viajan
               por mensajes y el Schema, si se usa, es solo una proyección mínima
               (DEC-009); validación manual con safeParse de packages/protocol y
               respuesta rejected (nunca la validación nativa, que desconecta con
               4002); resincronización propia por índice de evento, que reenvía
               también el fin de partida a quien vuelve; la lógica de la partida va
               separada de la clase Room para testearla sin red; las actualizaciones
               de Colyseus solo con los E2E de reconexión en verde.
Razón:         Spike con prototipos reales de ambos (ESP-005): Colyseus 35/40 frente
               a Nakama 30/40. Los dos ejecutan rules-core y reconectan; Colyseus
               gana en latencia (0,2-1,5 ms por intención frente a hasta 200 ms por
               tick), despliegue (1 proceso de ~120 MB frente a Nakama + PostgreSQL)
               y velocidad de E2E; Nakama gana en cuentas, chat y matchmaker de
               serie, que se cubrirán con @colyseus/auth y salas propias (T3). La
               premisa de ESP-001 de que el runtime de Nakama impedía compartir el
               núcleo resultó falsa. Riesgo: API de Colyseus muy cambiante (28
               versiones de 0.18 en 6 meses).
Trazabilidad:  Especificación: okf/plan/ESP-005
               Requisitos/HU: REQ-030, REQ-035, REQ-036
               Código: (F2 T2.2) apps/server, spikes/colyseus/
Relacionadas:  [[DEC-002]], [[DEC-003]], [[DEC-004]], [[DEC-009]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```
