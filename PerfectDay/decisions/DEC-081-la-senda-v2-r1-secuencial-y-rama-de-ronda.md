---
id: DEC-081
type: decision
title: "La Senda v2: R1 secuencial y rama de ronda"
status: vigente
tags: [decision, roguelite, proceso, nivel-media]
relations:
  traces_to: [ESP-012, BRIEF-V2-ORQUESTACION]
  related: [ESP-012, ESP-009]
---

# DEC-081 — La Senda v2: R1 secuencial y rama de ronda

```text
ID:            DEC-081
Fecha:         2026-11-20
Nivel:         media
Título:        La Senda v2: R1 secuencial y rama de ronda
Decisión:      Los carriles de cada ronda se fusionan en una rama de ronda
               (`perfectday/senda2-r<n>`), no en `perfectday/senda`, que recibe una
               sola fusión por ronda, la de cierre, con la verificación completa, la
               batería E2E y `tests/run_tests.py` en verde. La ronda 1 es secuencial,
               de uno en uno (A → U → N → S → C): cada carril nace de la rama de
               ronda tal como la dejó el anterior y la entrega con su propia
               verificación en verde (completa; de núcleo; de núcleo y simulador). No
               hay puente de compilación ni cuarentena de tests: ningún carril
               adapta, toca ni desactiva código o tests de otro; los rojos
               intermedios viven solo en la rama de ronda y son los de las tablas de
               ESP-012 §6.3.1. Las rondas 2 y 3 mantienen carriles en paralelo, con
               orden de fusión fijo e integración del carril C al final. No sustituye
               ninguna decisión: cambia el procedimiento de v1 (ESP-009), que no
               tenía decisión registrada.
Razón:         Decisión de Miki del 2026-11-20 (P-22). En v1 los carriles en paralelo
               se fusionaban directamente en la rama de integración sobre un contrato
               que cambiaba. En v2 el carril N elimina API que usan S y C: la
               alternativa (un puente de compilación con cuarentena) obligaba a N a
               tocar código ajeno y a desactivar tests. La cadena tarda más (la
               duración de R1 es la suma de sus cinco carriles), pero cada eslabón se
               verifica por separado y `perfectday/senda` nunca recibe una ronda a
               medias.
Trazabilidad:  Especificación: ESP-012 §6.3, §6.3.1 y §6.6; BRIEF-V2-ORQUESTACION §2
               Requisitos/HU: ninguno
               Código: ninguno (procedimiento de integración)
Relacionadas:  [[ESP-012]], [[ESP-009]]
Estado:        vigente (aprobada por Miki el 2026-11-20)
```
