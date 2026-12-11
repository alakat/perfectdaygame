---
id: DEC-111
type: decision
title: "Crónica compartible en el fragmento del enlace"
status: vigente
tags: [decision, senda, compartir, nivel-media]
relations:
  traces_to: [PEND-EXP-CARTUCHO]
  implemented_by: [packages/senda/src/chronicle.ts, apps/client/src/game/senda/cronicaWeb.ts, apps/client/src/ui/senda/CronicaWeb.tsx]
  related: [DEC-054, DEC-079]
---
# DEC-111 — Crónica compartible en el fragmento del enlace

```text
ID:            DEC-111
Fecha:         2026-12-09
Nivel:         media
Título:        Crónica compartible en el fragmento del enlace
Decisión:      El núcleo resume la senda parada a parada (sendaChronicle, con nombres y no ids). «Compartir» da un enlace /cronica#v1.<datos> con la crónica comprimida (deflate-raw y base64url): sin servidor, sin cuenta y sin re-simular. La web enseña la escena final, la compañía, los puntos desglosados y la línea de paradas; un enlace dañado muestra un aviso amable y decodificar nunca lanza.
Razón:         P-12: compartir sin infraestructura. Las batallas las juega una persona y no caben en un enlace, así que se guarda la crónica ya resumida (la más larga encontrada ocupa unos 1,4 KB).
Trazabilidad:  Especificación: okf/plan/PENDIENTES-exp-cartucho.md, okf/plan/ANALISIS-feedback-y-dano.md
               Casos: TC-1104..TC-1111
               Código: packages/senda/src/chronicle.ts, apps/client/src/game/senda/cronicaWeb.ts, apps/client/src/ui/senda/CronicaWeb.tsx (rama perfectday/exp-ola4, integrada en perfectday/exp-cartucho)
Relacionadas:  [[DEC-054]], [[DEC-079]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
