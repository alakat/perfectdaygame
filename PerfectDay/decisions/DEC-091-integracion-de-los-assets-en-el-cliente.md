---
id: DEC-091
type: decision
title: "Los assets aprobados sustituyen al arte procedural, que queda de respaldo"
status: vigente
tags: [decision, arte, assets, tablero, interfaz, nivel-alta]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/src/art/assets.ts, apps/client/src/board/arteTablero.ts, apps/client/src/ui/cartucho/Arte.tsx]
  refines: [DEC-039, DEC-089, DEC-090]
  related: [DEC-086, DEC-087]
---

# DEC-091 — Los assets aprobados sustituyen al arte procedural, que queda de respaldo

```text
ID:            DEC-091
Fecha:         2026-12-02
Nivel:         alta
Título:        Los assets aprobados sustituyen al arte procedural, que queda de respaldo
Decisión:      El cliente pinta tablero y pantallas con los 86 assets de pixel art que Miki
               aprobó (DEC-089). Reglas de integración:
               1. Una sola puerta: art/assets.ts lee el manifiesto que genera
                  okf/arte/assets/tools/promover.py; nadie referencia rutas de imagen a mano.
               2. Respaldo: si un asset falta o no carga, se pinta el arte procedural de
                  DEC-039. En el tablero, pieza a pieza; en una escena compuesta (portada,
                  hoguera, mercado, mapa, podio), la escena entera, para no mezclar estilos.
               3. Bando visual: azul = compañía (lado A), rojo = rival (lado B).
               4. Escala: tablero isométrico con rombo fijo de 128 px; sprites a tamaño real
                  y alto relativo por alto_final (Soldado 96 = referencia); solo factores
                  enteros o la mitad, salvo excepciones anotadas: roca a 0,75 y árbol a 0,6
               (86 px; a 144 px tapaba entera a la unidad de detrás, petición de Miki
               del 2026-12-03).
               5. Región del terreno (suelo, cortado, obstáculos, mapa) = acto de la parada;
                  fuera de La Senda, La Marca.
               6. Aro de veteranía en toda unidad con rango 1-6. En pantallas sustituye a la
                  peana de bando; en el tablero se conserva debajo la base de bando (DEC-077).
               7. Obstáculos de pie con volumen y orden de profundidad; si tapan más de medio
                  cuerpo de una unidad, se aclaran y la unidad lleva su silueta de bando.
Razón:         Miki aprobó los 86 assets tras tres rondas y pidió «la implementación
               completa» (2026-12-02). DEC-039 ya preveía que la biblioteca procedural
               cambiase de implementación al llegar el pixel art. El respaldo evita huecos
               si una imagen no carga. Miki pidió que los obstáculos «tengan volumen» en el
               juego. Las proporciones las fija el sprite ancla (DEC-089).
Trazabilidad:  Especificación: ESP-011 (se actualizará al validar la prueba)
               Casos: TC-850..859 (tablero), TC-870..885 (pantallas)
               Código: apps/client/src/art/assets.ts, art/arte-manifiesto.json,
               board/arteTablero.ts, board/sueloArte.ts, board/Board.ts, board/iso.ts,
               ui/cartucho/Arte.tsx, ui/cartucho/SpriteUnidad.tsx, ui/base/Retrato.tsx,
               ui/senda/sueloArteSvg.tsx (rama perfectday/exp-cartucho)
Relacionadas:  [[DEC-039]], [[DEC-086]], [[DEC-087]], [[DEC-089]], [[DEC-090]], [[DEC-077]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
