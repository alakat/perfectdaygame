---
id: DEC-056
type: decision
title: "La Senda: caídas, cicatrices y muerte definitiva"
status: vigente
tags: [decision, roguelite, diseno-de-juego, progresion, nivel-alta]
relations:
  traces_to: [ESP-008, REQ-040]
  related: [DEC-054, DEC-055, DEC-018, DEC-080]
---

# DEC-056 — La Senda: caídas, cicatrices y muerte definitiva

```text
ID:            DEC-056
Fecha:         2026-11-18
Nivel:         alta
Título:        La Senda: caídas, cicatrices y muerte definitiva
Decisión:      En La Senda una unidad eliminada en una batalla que se gana no muere:
               cae y vuelve con el 25 % de sus PV. Si había empezado la batalla
               malherida (menos del 50 % de sus PV), recibe además una cicatriz: −1
               permanente a un atributo. Una unidad con 2 cicatrices que debería
               recibir otra muere de forma definitiva. Los PV perdidos se arrastran de
               una batalla a la siguiente. Perder una batalla termina la senda.
               Desde DEC-080 esta regla de caídas rige en el modo sin muerte
               permanente.
Razón:         Medido con el simulador: quien gana una batalla pareja pierde entre un
               tercio y más de la mitad de sus unidades. Con muerte definitiva en cada
               caída la compañía se hundiría en dos batallas. La regla elegida mantiene
               la tensión, da sentido a descansar y rotar unidades, y genera historia
               (unidades veteranas marcadas). Descartado: muerte definitiva directa
               (inviable con esta letalidad) y caídas sin consecuencia (quita el riesgo
               y el apego).
Trazabilidad:  Especificación: ESP-008 §2.4 y §6.3
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto)
Relacionadas:  [[DEC-054]], [[DEC-055]], [[DEC-018]], [[DEC-080]]
Estado:        vigente (aprobada por Miki el 2026-11-19)
```
