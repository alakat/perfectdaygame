---
id: DEC-093
type: decision
title: "La experiencia ganada se ve en la pantalla de victoria: «+N» sobre el sprite, rótulo y progreso al siguiente rango"
status: vigente
tags: [decision, interfaz, senda, experiencia, cartucho, nivel-media]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/src/ui/senda/Fases.tsx, apps/client/src/ui/cartucho/SpriteUnidad.tsx, apps/client/src/ui/cartucho/cartucho-pantallas-c.css]
  refines: [DEC-086]
  related: [DEC-066, DEC-079, DEC-090]
---

# DEC-093 — La experiencia ganada se ve en la pantalla de victoria

```text
ID:            DEC-093
Fecha:         2026-12-03
Nivel:         media
Título:        La experiencia ganada se ve en la pantalla de victoria: «+N» sobre el sprite,
               rótulo y progreso al siguiente rango
Decisión:      En la pantalla de fin de batalla del Cartucho isométrico, cada unidad muestra:
               1. El «+N» de experiencia ganada (y MVP / «¡Ascenso!») flotando por encima del
                  sprite, desplazado lo que sobresale el sprite (aro de veteranía incluido)
                  más 4 px, nunca debajo de él.
               2. Un rótulo visible «Experiencia» con su icono (no solo para lectores de
                  pantalla).
               3. Bajo la barra, la experiencia acumulada frente al umbral del siguiente rango
                  (p. ej. 10/40). Los valores vienen del núcleo (DEC-079): la interfaz no los
                  recalcula.
Razón:         Miki (2026-12-03) no veía la experiencia tras la misión. La causa: el aro de
               veteranía (DEC-090) hacía crecer el sprite, que tapaba el «+N», y al rehacer las
               pantallas para el Cartucho (DEC-086) el rótulo y el progreso habían quedado solo
               para lectores de pantalla.
Trazabilidad:  Especificación: ESP-011 (se actualizará al validar la prueba)
               Casos: TC-900..904
               Código: ui/senda/Fases.tsx, ui/cartucho/SpriteUnidad.tsx (sobresaleSprite),
               ui/cartucho/cartucho-pantallas-c.css (rama perfectday/exp-cartucho, commit e31d227)
Relacionadas:  [[DEC-066]], [[DEC-079]], [[DEC-086]], [[DEC-090]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
