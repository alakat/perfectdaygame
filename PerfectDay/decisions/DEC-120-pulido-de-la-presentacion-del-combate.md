---
id: DEC-120
type: decision
title: "Pulido de la presentación del combate (ola 5)"
status: vigente
tags: [decision, combate, interfaz, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8]
  implemented_by: [apps/client/src/game/prevision.ts, apps/client/src/game/senda/ficha.ts, apps/client/src/game/senda/tras.ts, apps/client/src/game/peligro.ts, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/senda/SendaScreen.tsx, apps/client/src/ui/senda/Batalla.tsx]
  related: [DEC-079, DEC-099, DEC-100, DEC-103, DEC-104]
---
# DEC-120 — Pulido de la presentación del combate (ola 5)

```text
ID:            DEC-120
Fecha:         2026-12-10
Nivel:         media
Título:        Pulido de la presentación del combate (ola 5)
Decisión:      (1) El daño del menú de acciones se recorta a la vida del objetivo, como el pronóstico.
               (2) La ficha abierta desde la batalla conserva los estados de toda la compañía al cambiar de unidad con las flechas.
               (3) En táctil, con la zona de peligro encendida, el primer toque muestra el detalle de la casilla y el segundo la cierra (o mueve, si es destino de «Mover»); con un arma elegida manda el pronóstico.
               (4) La cabecera de La Senda muestra la senda anterior hasta que el tablero enseña el final de la batalla.
Razón:         Flecos de las olas 3 y 4. Es solo presentación (DEC-079); la reproducción sincronizada (DEC-099) se extiende a la cabecera. Descartado: resolver la batalla más tarde, porque afectaría al guardado.
Trazabilidad:  Especificación: okf/plan/PLAN-olas-5-a-8.md (ola 5)
               Casos: TC-1300, TC-1301, TC-1305, TC-1306, TC-1310, TC-1312, TC-1314, TC-1315
               Código: game/prevision.ts, game/senda/ficha.ts, game/senda/tras.ts, game/peligro.ts, ui/MatchScreen.tsx, ui/senda/SendaScreen.tsx, ui/senda/Batalla.tsx (rama perfectday/exp-ola5)
Relacionadas:  [[DEC-079]], [[DEC-099]], [[DEC-100]], [[DEC-103]], [[DEC-104]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
