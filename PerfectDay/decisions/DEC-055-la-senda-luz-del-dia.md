---
id: DEC-055
type: decision
title: "La Senda: la luz del día, 1 UT de batalla = 1 minuto"
status: borrador
tags: [decision, roguelite, diseno-de-juego, tiempo, nivel-alta]
relations:
  traces_to: [ESP-008, REQ-040]
  related: [DEC-006, DEC-054, DEC-056]
---

# DEC-055 — La Senda: la luz del día, 1 UT de batalla = 1 minuto

```text
ID:            DEC-055
Fecha:         2026-11-18
Nivel:         alta
Título:        La Senda: la luz del día, 1 UT de batalla = 1 minuto
Decisión:      La senda dura un día de 720 minutos de luz (06:00 a 18:00). Al terminar
               cada batalla se resta de la luz el reloj de partida final, a razón de 1
               UT = 1 minuto; descansar en un campamento cuesta 60 minutos. Cuando la
               luz se agota cae la noche: el presupuesto de cada rival sube un 10 % por
               hora de retraso empezada, hasta el 50 %. La senda no termina por falta
               de luz. Llegar al final con luz puntúa y es condición del día perfecto.
Razón:         Lleva al viaje la idea central del juego (el tiempo es la moneda) y pone
               precio a las conductas que rompen un roguelite táctico: curarse sin
               límite antes de rematar y esperar sin riesgo. Las mediciones con el
               simulador dan una mediana de 41 a 66 UT por batalla, así que 10 batallas
               y algún descanso caben en 720 minutos sin inventar una escala.
               Descartado: límite de turnos por batalla (ajeno a la pila de activación)
               y derrota al agotarse la luz (demasiado punitivo; un recargo deja
               jugar).
Trazabilidad:  Especificación: ESP-008 §7
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto), apps/client/src/ui/senda (previsto)
Relacionadas:  [[DEC-006]], [[DEC-054]], [[DEC-056]]
Estado:        propuesta (pendiente de revisión de Miki)
```
