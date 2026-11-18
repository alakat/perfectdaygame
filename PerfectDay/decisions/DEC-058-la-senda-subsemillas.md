---
id: DEC-058
type: decision
title: "La Senda: subsemillas por parada"
status: borrador
tags: [decision, roguelite, determinismo, rng, nivel-media]
relations:
  traces_to: [ESP-009, REQ-040]
  related: [DEC-008, DEC-054]
---

# DEC-058 — La Senda: subsemillas por parada

```text
ID:            DEC-058
Fecha:         2026-11-18
Nivel:         media
Título:        La Senda: subsemillas por parada
Decisión:      Cada sorteo de La Senda (mapa, rivales, botín, ascensos, cicatrices,
               nombres, encuentros) usa una subsemilla calculada a partir de la semilla de
               la senda y de unas etiquetas fijas (por ejemplo «botin» y el
               identificador de la parada), no un único generador que avanza. La
               semilla de cada batalla es también una subsemilla; las tiradas dentro de
               la batalla siguen siendo las del núcleo de reglas.
Razón:         Con un único generador, cualquier decisión del jugador desplazaría todos
               los sorteos posteriores: dos jugadores con la misma semilla verían
               sendas distintas y los tests serían frágiles. Con subsemillas, lo que
               ocurre en una parada no altera las demás: la senda del día es comparable
               entre jugadores, la senda se puede validar por reproducción y los tests
               fijan un sorteo sin fijar toda la partida.
Trazabilidad:  Especificación: ESP-009 §4.2
               Requisitos/HU: REQ-040
               Código: packages/senda/src/rng.ts (previsto)
Relacionadas:  [[DEC-008]], [[DEC-054]]
Estado:        propuesta (pendiente de revisión de Miki)
```
