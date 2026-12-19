---
id: DEC-134
type: decision
title: "Recursos que tocan los eventos y efectos nuevos que piden"
status: vigente
tags: [decision, senda, eventos, nivel-alta]
relations:
  traces_to: [MACRO-SENDA-LARGA, ESP-014]
  related: [DEC-132, DEC-133, DEC-069, DEC-056, DEC-061, DEC-066, DEC-124]
---
# DEC-134 — Recursos que tocan los eventos y efectos nuevos que piden

```text
ID:            DEC-134
Fecha:         2026-12-16
Nivel:         alta
Título:        Recursos que tocan los eventos y efectos nuevos que piden
Decisión:      Los eventos de la senda actúan sobre: provisiones (ganar y perder), tiempo (solo gastar tramos de más), reliquias (según su Tier), plazas de despliegue (perder siempre temporal; ganar temporal o fija), la ruta (cambiar paradas o acortar; infrecuente) y las unidades de la compañía: ganar o perder una unidad, ganar o perder una enseñanza, ganar experiencia, subir un rango (siempre con precio: ausencia de medio día o de varias paradas, provisiones, sacrificio), herir o curar, poner o quitar estados positivos y negativos, y ganar cicatrices positivas o negativas. Esto pide al motor efectos nuevos: reliquia por Tier, plaza temporal o fija, ruta, ausentar, expulsar, ascender, quitar enseñanza, cicatriz con signo, bendición (estado positivo temporal) y combate. Cambia dos reglas anteriores: (1) la experiencia puede ganarse en un evento (antes solo se compraba; ESP-012 §4.4 regla 5): en encrucijada con coste y, sin coste, solo en cantidad pequeña; (2) existe la cicatriz positiva (+1 a un atributo), que no cuenta para el tope de cicatrices de DEC-056.
Razón:         Lista de recursos dada por Miki (2026-12-16). Las dos reglas que cambian se derivan de su lista («ganar experiencia», «cicatrices positivas o negativas») y quedan señaladas a Miki para confirmación.
Trazabilidad:  Especificación: okf/plan/ESP-014-eventos-de-la-senda-diseno.md §2 y §5
               Código: packages/content/data/senda.json y núcleo de la senda (efectos nuevos, pendiente)
Relacionadas:  [[DEC-132]], [[DEC-133]], [[DEC-069]], [[DEC-056]], [[DEC-066]]
Estado:        vigente; pendiente de implementar
```
