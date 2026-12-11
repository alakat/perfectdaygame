---
id: DEC-100
type: decision
title: "Zona de peligro a la vista, con quién, cuándo y cuánto"
status: vigente
tags: [decision, combate, interfaz, feedback, nivel-media]
relations:
  supersedes: [DEC-092]
  traces_to: [ESP-013]
  implemented_by: [packages/rules-core/src/threats.ts, apps/client/src/game/peligro.ts, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-042, DEC-095]
---
# DEC-100 — Zona de peligro a la vista, con quién, cuándo y cuánto

```text
ID:            DEC-100
Fecha:         2026-12-09
Nivel:         media
Título:        Zona de peligro a la vista, con quién, cuándo y cuánto
Decisión:      La zona de peligro sale del menú «Ajustes» a un botón «Peligro (P)» visible
               bajo «Ajustes» (la tecla P sigue). Con la zona encendida, al señalar una
               casilla aparece una tarjeta con quién amenaza, cuándo actúa (orden y UT),
               si es tras moverse y cuánto daño hace (a la unidad activa si la casilla
               está vacía). El detalle lo calcula el núcleo (threatsWithDamage). Con un
               arma elegida manda el pronóstico.
Razón:         Hallazgo A-09 (la zona estaba enterrada en Ajustes y no decía quién ni
               cuándo) y la indicación de Miki en D-7/D-8: «debe ser sencillo».
               Sustituye en parte a DEC-092: el resto de conmutadores sigue en Ajustes.
Trazabilidad:  Especificación: okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1012, TC-1013, TC-1018, TC-1019
               Código: packages/rules-core/src/threats.ts, apps/client/src/game/peligro.ts,
               ui/MatchScreen.tsx, ui/combate/Bocadillo.tsx, ui/combate/ola3-combate.css
               (rama perfectday/exp-ola3)
Sustituye a:   DEC-092 (en parte)
Relacionadas:  [[DEC-042]], [[DEC-095]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
