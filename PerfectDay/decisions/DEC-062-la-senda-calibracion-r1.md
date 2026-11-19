---
id: DEC-062
type: decision
title: "La Senda: calibración de la ronda 1, 3 minutos por UT"
status: vigente
tags: [decision, roguelite, balance, tiempo, nivel-media]
relations:
  traces_to: [ESP-008, ESP-009, REQ-075, HU-045]
  implemented_by: [packages/content/data/senda.json]
  related: [DEC-055, DEC-056, DEC-060]
---

# DEC-062 — La Senda: calibración de la ronda 1, 3 minutos por UT

```text
ID:            DEC-062
Fecha:         2026-11-19
Nivel:         media
Título:        La Senda: calibración de la ronda 1, 3 minutos por UT
Decisión:      Valores de senda.json tras la calibración de R1 con el simulador:
               reloj.minutosPorUT 3 (antes 1), rivales.presupuestoPorParada 2
               (antes 6), caidas.pvRetorno 0,6 (antes 0,25),
               caidas.umbralMalherida 0,3 (antes 0,5), descansos.alto.cura
               0,35 (antes 0,2) y descansos.acampar.cura 0,75 (antes 0,5). Son
               valores provisionales: R2 los recalibra con la senda completa.
Razón:         Barrido de la conversión (200 sendas del jugador automático
               cauto): con 1 minuto por UT el 89 % de las sendas ganadas llega
               antes del plazo y el plazo no condiciona; con 5 solo el 10 %;
               con 3, el 48 % (58 % con la configuración final), las batallas
               de noche o crepúsculo suben al 34 % y jugar rápido pesa, que es
               lo que pidió Miki al no fijar la conversión. Con los números de
               partida cauto ganaba el 10,9 %; tras los ajustes, el 37,4 %
               (objetivo de R1: 50–70 %, no alcanzado sin bajar el presupuesto
               inicial por debajo de 20). Los Cazadores ganan el 15,5 % frente
               al 52 % de La Guardia: no se corrige con números y queda para
               Miki (composición o rango de la compañía).
Trazabilidad:  Especificación: ESP-008 §7 y §14; ESP-009 §6
               Requisitos/HU: REQ-075, HU-045
               Código: packages/content/data/senda.json
Relacionadas:  [[DEC-055]], [[DEC-056]], [[DEC-060]]
Estado:        vigente (calibración del simulador en R1, 2026-11-19; pendiente de la prueba jugando de Miki)
```
