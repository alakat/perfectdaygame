---
id: DEC-138
type: decision
title: "Mapa de la senda por pisos y caminos que se cruzan"
status: vigente
tags: [decision, senda, mapa, generador, nivel-alta]
relations:
  traces_to: [ESP-015, MACRO-SENDA-LARGA]
  supersedes: [DEC-123, DEC-124]
  related: [DEC-118, DEC-125, DEC-058]
---
# DEC-138 — Mapa de la senda por pisos y caminos que se cruzan

```text
ID:            DEC-138
Fecha:         2026-12-19
Nivel:         alta
Título:        Mapa de la senda por pisos y caminos que se cruzan
Decisión:      La compañía recorre entre 20 y 30 nodos por acto (hoy 12) y después el jefe. El mapa de cada acto es una rejilla con varios caminos que suben piso a piso y se cruzan, de modo que se puede pasar de una ruta a otra; se ve entero desde el principio. Reparto de nodos: 60 % combates, 25 % encrucijadas y 15 % entre campamentos y mercados, que pasan a ser raros. Las 32 encrucijadas se reparten sin repetir. Reglas de colocación y parámetros en ESP-015 §4.
Razón:         Miki: las rutas actuales se parecen mucho y elegir importa poco; apenas se puede cambiar de ruta; se usan poco las encrucijadas; mercado y campamento deben ser raros. Referencia que dio: la elección de camino de Slay the Spire. Descartada mi primera lectura (una fila con pocas bifurcaciones).
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md §4
               Código: packages/senda/src/map.ts, rival.ts, stops.ts; packages/content/data/senda.json (actos, pesos, curaciones)
Sustituye a:   DEC-123 (12 etapas y pesos), DEC-124 (un campamento garantizado por camino)
Relacionadas:  [[DEC-118]], [[DEC-125]], [[DEC-058]], [[DEC-139]]
Estado:        vigente; pendiente de implementar
```
