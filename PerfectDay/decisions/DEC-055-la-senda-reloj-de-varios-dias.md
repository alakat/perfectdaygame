---
id: DEC-055
type: decision
title: "La Senda: reloj de varios días, 1 UT de batalla = 1 minuto, y plazo"
status: borrador
tags: [decision, roguelite, diseno-de-juego, tiempo, nivel-alta]
relations:
  traces_to: [ESP-008, REQ-040]
  related: [DEC-006, DEC-054, DEC-056, DEC-059, DEC-060, DEC-061]
---

# DEC-055 — La Senda: reloj de varios días, 1 UT de batalla = 1 minuto, y plazo

```text
ID:            DEC-055
Fecha:         2026-11-19
Nivel:         alta
Título:        La Senda: reloj de varios días, 1 UT de batalla = 1 minuto, y plazo
Decisión:      La senda tiene un reloj continuo que empieza el día 1 a las 06:00 y
               recorre varios días con sus noches. Lo mueven tres cosas: marchar
               entre paradas (90, 120 o 150 minutos por camino), combatir (el reloj
               de partida final, a razón de 1 UT = 1 minuto) y descansar. El día se
               divide en cuatro franjas: alba (06-08), día (08-18), ocaso (18-20) y
               noche (20-06). El plazo es la medianoche que cierra el día 3; pasado
               el plazo el presupuesto de cada rival sube un 10 % por hora de retraso
               empezada, hasta el 50 %, y la senda no termina. Más de 24 horas sin
               acampar ponen a la compañía en vigilia (Agotamiento). El día perfecto
               pasa a ser un día de alba a alba con 2 batallas ganadas y ninguna
               caída; la senda perfecta exige además vencer antes del plazo sin
               muertes ni cicatrices.
Razón:         Miki aprobó el 2026-11-19 la idea de los minutos y pidió potenciarla:
               que la senda recorra varios días y noches para poder tener unidades,
               armas y habilidades que cambien con la luz. Un solo día de 720 minutos
               dejaba la noche como castigo y no como terreno de juego. Las marchas
               con duración hacen que un acto ocupe unas 14 horas, de modo que el
               ritmo natural es un acto por día y la noche obliga a decidir entre
               dormir y seguir. El plazo sustituye a la luz agotada como freno del
               descanso sin límite. Descartado: límite de turnos por batalla (ajeno a
               la pila de activación), derrota al pasar el plazo (demasiado punitivo)
               y un reloj que solo avance con las batallas (no llegaría nunca a la
               noche).
Trazabilidad:  Especificación: ESP-008 §7
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto), apps/client/src/ui/senda (previsto)
Relacionadas:  [[DEC-006]], [[DEC-054]], [[DEC-056]], [[DEC-059]], [[DEC-060]], [[DEC-061]]
Estado:        propuesta (reescrita el 2026-11-19 con las indicaciones de Miki; pendiente de su revisión)
```
