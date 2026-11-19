---
id: DEC-063
type: decision
title: "La Senda: calibración de la senda completa (ronda 2)"
status: vigente
tags: [decision, roguelite, balance, tiempo, nivel-media]
relations:
  supersedes: [DEC-062]
  traces_to: [ESP-008, ESP-009, REQ-075, HU-045]
  implemented_by: [packages/content/data/senda.json]
  related: [DEC-055, DEC-056, DEC-060, DEC-061]
---

# DEC-063 — La Senda: calibración de la senda completa (ronda 2)

```text
ID:            DEC-063
Fecha:         2026-11-19
Nivel:         media
Título:        La Senda: calibración de la senda completa (ronda 2)
Decisión:      Valores de senda.json tras calibrar la senda de tres actos con el
               simulador (1 000 sendas por política y compañía): 3 minutos por UT;
               plazo 5040 (mediodía del día 4, no la medianoche del día 3 del
               diseño); franja de día desde las 07:30; día perfecto con 1 batalla;
               presupuesto rival 20 + 1 por parada, élites y jefes sin recargo,
               jefe final con lancero y mago de rango 2; 2 galones por batalla y
               umbrales 1/3/6/10; caídas al 60 % y malherida bajo el 30 %; curas
               del alto 35 % y de acampar 75 %; descansos a 2 y 3 provisiones por
               unidad; malos encuentros al 40 % (marcha nocturna) y 50 % (al raso).
Razón:         Con los números del diseño el jugador automático cauto ganaba el
               0 % y perdía en la parada 3. Barrido de la conversión: 1 min/UT
               deja el plazo sin peso; 5 min/UT da 4,1 días, por encima del
               objetivo de 2,5-3,5; 3 min/UT con plazo 5040 da 3,2 días y el 68 %
               de las ganadas antes del plazo (con 4680, el alba del día 4, cauto
               acampa hasta el plazo y llega tarde). Cumplen 7 de 14 indicadores.
               No se alcanzan con números: victorias de cauto (20 %, objetivo
               25-40 %), ventaja de luz (1,7 puntos, objetivo 8-15), muertes (0),
               diferencia entre compañías (Los Cazadores 5 % frente a La Guardia
               35 %; con lancero en lugar de druida suben al 24,5 %) y botín del
               jugador codicioso (galón 100 %). Quedan para la ronda 3 y para la
               prueba de Miki. Decidida por la sesión principal al encadenar las
               rondas por decisión de Miki; pendiente de su prueba jugando.
Trazabilidad:  Especificación: ESP-008 §7.5 y §14; ESP-009 §6
               Requisitos/HU: REQ-075, HU-045
               Código: packages/content/data/senda.json
Sustituye a:   DEC-062
Relacionadas:  [[DEC-055]], [[DEC-056]], [[DEC-060]], [[DEC-061]]
Estado:        vigente (2026-11-19; pendiente de la prueba jugando de Miki)
```
