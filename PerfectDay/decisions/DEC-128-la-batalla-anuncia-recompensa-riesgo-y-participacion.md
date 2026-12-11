---
id: DEC-128
type: decision
title: "La batalla de La Senda anuncia su recompensa, su riesgo y quién participa"
status: vigente
tags: [decision, combate, interfaz, nivel-media]
relations:
  traces_to: [PLAN-OLAS-5-8]
  implemented_by: [packages/senda/src/prevision.ts, packages/senda/src/battle.ts, packages/senda/src/core.ts, apps/client/src/ui/senda/Batalla.tsx, apps/client/src/ui/combate/Timeline.tsx]
  related: [DEC-066, DEC-071, DEC-079, DEC-080, DEC-121]
---
# DEC-128 — La batalla de La Senda anuncia su recompensa, su riesgo y quién participa

```text
ID:            DEC-128
Fecha:         2026-12-10
Nivel:         media
Título:        La batalla de La Senda anuncia su recompensa, su riesgo y quién participa
Decisión:      El núcleo expone battleReward (fórmula única, la usa resolveBattle), previewBattleReward, fallRisks (en modo clásico: cicatriz o muerte) y battleParticipants. La interfaz enseña la recompensa en el despliegue y en el chip, la regla de participación con una marca en la cola de turnos, y una calavera con aviso para la unidad malherida con las cicatrices llenas. Con muerte permanente, el aviso dice que caer es morir. Por debajo de 1100 px de ancho, el chip pierde la barra del medidor.
Razón:         Hallazgos A-05, A-15 y A-16: la previsión sale del núcleo (DEC-079). El aviso anterior prometía una cicatriz también con muerte permanente, y era falso.
Trazabilidad:  Especificación: okf/plan/PLAN-olas-5-a-8.md (ola 6), okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1400, TC-1401, TC-1403, TC-1410, TC-1414, TC-1415
               Código: packages/senda/src/prevision.ts, battle.ts, core.ts, stops.ts; apps/client/src/ui/senda/Batalla.tsx, ui/combate/Timeline.tsx, game/senda/textosBatalla.ts (rama perfectday/exp-ola6)
Relacionadas:  [[DEC-066]], [[DEC-071]], [[DEC-079]], [[DEC-080]], [[DEC-121]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
