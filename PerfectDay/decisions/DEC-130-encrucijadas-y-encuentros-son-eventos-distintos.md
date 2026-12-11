---
id: DEC-130
type: decision
title: "Encrucijadas y encuentros son eventos distintos"
status: vigente
tags: [decision, senda, nivel-alta]
relations:
  supersedes: [DEC-119]
  traces_to: [MACRO-SENDA-LARGA]
  related: [DEC-054, DEC-061, DEC-089, DEC-118]
---
# DEC-130 — Encrucijadas y encuentros son eventos distintos

```text
ID:            DEC-130
Fecha:         2026-12-10
Nivel:         alta
Título:        Encrucijadas y encuentros son eventos distintos
Decisión:      La Senda tiene dos tipos de evento. ENCRUCIJADA: parada con una decisión importante siempre; base de 30, con 20 % negativas, 20 % positivas y 60 % grises; se juega en una vista propia (como campamento, mercado o combate). ENCUENTRO: castigo por no esperar al día (marcha nocturna o acampada al raso); decisión pequeña o ninguna; base de 15, con 70 % negativos, 25 % grises y 5 % positivos (10, 4 y 1); se muestra en un widget emergente informativo. El arte de cada tipo es distinto. Ambos se diseñan en la web «Eventos de La Senda» y solo pasan a senda.json los aprobados por Miki.
Razón:         Corrección de Miki (2026-12-10): DEC-119 mezclaba los dos tipos en una sola base de «encuentros» con un único reparto 20/20/60. El castigo nocturno debe ser mayormente malo y ligero de decisión; la decisión con peso vive en la encrucijada.
Trazabilidad:  Especificación: okf/plan/MACRO-senda-larga-y-encuentros.md
               Código: packages/content/data/senda.json (`encuentros` = encrucijadas, `malosEncuentros` = encuentros; renombrado pendiente), interfaz de la senda (pendiente)
Sustituye a:   DEC-119
Relacionadas:  [[DEC-054]], [[DEC-061]], [[DEC-089]], [[DEC-118]]
Estado:        vigente; pendiente de implementar
```
