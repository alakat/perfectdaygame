---
id: DEC-065
type: decision
title: "La Senda: reloj por tramos"
status: vigente
tags: [decision, roguelite, reloj, nivel-alta]
relations:
  supersedes: [DEC-055]
  traces_to: [ESP-010, ESP-011, ESP-012, REQ-075, REQ-076, REQ-095, HU-045, HU-049, HU-065]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/clock.ts, packages/senda/src/battle.ts, packages/senda/src/types.ts, apps/client/src/ui/senda/Cabecera.tsx]
  related: [DEC-137, DEC-059, DEC-071]
---

# DEC-065 — La Senda: reloj por tramos

```text
ID:            DEC-065
Fecha:         2026-11-20
Nivel:         alta
Título:        La Senda: reloj por tramos
Decisión:      El reloj cuenta tramos: 40 por día, 10 por franja (alba, día, ocaso y
               noche). Las marchas gastan 2, 3 o 4; el alto, 3; una batalla, 1 por
               cada `reloj.utPorTramo` UT (10). Plazo, vigilia y recargo en tramos;
               el recargo pasa a ser unidades de refuerzo. Las reliquias de tiempo
               quitan o añaden tramos enteros o cambian `utPorTramo`.
Razón:         Miki encontró lioso el reloj de minutos y decidió el 2026-11-20 el
               modelo de tramos, que conserva que las UT de combate muevan el reloj.
               Un tramo equivale a 36 minutos del reloj calibrado y conserva el ritmo
               de un acto por día.
Trazabilidad:  Especificación: ESP-010 §2.3 y §2.4; ESP-011 §5.3; ESP-012 §4.4
               (reglas 1 a 3)
               Requisitos/HU: REQ-075, REQ-076, REQ-095, HU-045, HU-049, HU-065
               Código: packages/content/data/senda.json,
               packages/content/src/senda.ts, packages/senda/src/clock.ts,
               packages/senda/src/battle.ts, packages/senda/src/types.ts,
               apps/client/src/ui/senda/Cabecera.tsx
Sustituye a:   DEC-055
Relacionadas:  [[DEC-059]], [[DEC-071]]
Estado:        vigente (aprobada por Miki el 2026-11-20); cifras de la senda larga en DEC-125: plazo en el tramo 330, día perfecto con 5 batallas. Nota: plazo, recargo y vigilia retirados por DEC-137 (2026-12-19); el resto sigue vigente
```
