---
id: ANA-003
type: doc
title: Campo de batalla, terreno y mapas
status: vigente
tags: [analisis, reglas, mapas, terreno, movimiento, procedural]
relations:
  refines: [ANA-000]
  related: [ANA-A, ANA-B, ANA-C, ANA-D, REQ-003, REQ-034, REQ-050, REQ-051, REQ-052, DEC-007, DEC-010]
---

# Campo de batalla, terreno y mapas

Este documento cubre la rejilla, el movimiento, el terreno, el formato de los mapas de misión, los cuatro generadores de mapas existentes y el auto-tiling. La decisión de destino es [[DEC-010]]. Detalle en [[ANA-A]] §3.2 y en [[ANA-D]] §4-6.

## 1. Rejilla

- El campo de batalla (`BattelField`) es una matriz `Field[higth][weidth]` de casillas (`Field`).
- Cada casilla tiene `x`, `y`, `z` (altura, sin efecto en reglas ni render), el terreno (`TypeField`), la lista de apoyos proyectados (`supports`) y como mucho una unidad ocupante (`miniOcupant`).
- Conectividad de **4 vecinos**.
- Orientación del cliente: **Norte = +x, Sur = −x, Oeste = +y, Este = −y** (`BattelField.java:90-144`). El motor 3D usa otra (N = +z) ([[ANA-010]]). Hay que fijar un sistema de coordenadas único.
- Tamaños: las misiones usan 10×10; el multijugador, 17×17 fijo (`BattleDescription.java:27-31`). La demo 3D usa 12×12.

## 2. Movimiento

Implementado en `MasterMovement.java:118-164`:
- Se alcanzan todas las casillas con **coste acumulado ≤ MOV**, mediante una búsqueda recursiva que mejora costes. La casilla de origen queda excluida.
- **Coste de entrar en una casilla** (`Field.getPassCost`, `Field.java:88-95`): depende del terreno de destino.
- **Bloqueo:** solo bloquea una casilla **ocupada por otra unidad**, sea aliada o enemiga. No se puede atravesar ni terminar en ella.
- **Sin bloqueo por terreno ni línea de visión:** `Field.isBlock()` devuelve siempre `false` y la regla de ROCK está comentada (`Field.java:158-161`).
- **Coste en UT fijo** (`doMovementAction`): no depende de la distancia ([[ANA-002]]).
- **Al moverse:** se retira el apoyo de la unidad de las casillas antiguas, se mueve la unidad y se reproyecta el apoyo ([[ANA-005]]).
- «¡A por ellos!» añade las 4 casillas ortogonales sin coste ([[ANA-002]]).

Aspectos que hay que decidir explícitamente en [[REQ-003]] y [[DEC-010]]: línea de visión, bloqueo por terreno y coste en UT proporcional a la distancia.

## 3. Terreno

Tres taxonomías incompatibles conviven en el código. **Solo la primera tiene efecto en juego.**

| Terreno (`TypeField`) | Coste de paso | Bloquea | Símbolo en mapa de misión | Color 2D | Código 3D |
|---|---|---|---|---|---|
| GRASS | 1 | no | `-` (y cualquier carácter desconocido) | verde | 0 |
| TREE | 1 | no | `T` | verde claro | 0 (no se pinta) |
| ROCK | 3 | no (regla comentada) | `X` / `x` | gris | 1 |

- **`Terrain`** (máscara de bits del `SectorMapGenerator`):
  - suelos GRASS, PLAIN, ROAD, MONTAIN y COBBLED; COBBLED vale `0x9` y no es un bit propio, sino un bug;
  - obstáculos WOOD_HOUSE, STONE_HOUSE, ROCK y TREE.
  - Es solo taxonomía, sin propiedades de juego.
- **MapTools:** GROUND, MOUNTAIN (bloquea), PATH, WATER (bloquea) y BRIDGE. Es la única taxonomía con semántica de bloqueo.

Dirección: un modelo de terreno data-driven `{id, coste, transitable, bloquea_LdV, cobertura, tags}` con capas de suelo y obstáculo, partiendo de GRASS/TREE/ROCK = 1/1/3 ([[REQ-050]]).

## 4. Formato de mapa de misión

Lo carga `BattleFieldQuest.java:26-69`:

Mapa real de las tres misiones (`quest/tutorial/battlefield_tutorial.properties`):

```properties
battlefield.size=10,10
battlefield.row.9=----------
battlefield.row.8=x--------x
battlefield.row.7=xx------xx
battlefield.row.6=x--xxx---x
battlefield.row.5=--xx--xx--
battlefield.row.4=---xxx----
battlefield.row.3=x--------x
battlefield.row.2=xx------xx
battlefield.row.1=x--------x
battlefield.row.0=----------
```

- Una cadena por fila. `z = 1` fijo.
- Las tres misiones comparten **el mismo mapa**, casi simétrico, con rocas y sin árboles.
- **Bug:** crea `BattelField(y, x)` pero indexa `[i<x][j<y]`, así que solo funciona con mapas cuadrados.
- Las posiciones iniciales de las unidades se leen del fichero del ejército y no se validan contra el terreno.
- No hay zonas de despliegue definidas ([[REQ-034]]).

Dirección: mapas en formato Tiled, multicapa ([[REQ-051]]). Esto continúa la intención original de un mapa en 3 capas (formato Mappy: terreno, adornos, objetos; `DiskLoader.java:83-226`).

## 5. Los cuatro generadores

| Aspecto | `SimpleMapGenerator` | `SectorMapGenerator` | MapTools (`mapTools.MapGenerator`) | Mapa de la demo 3D |
|---|---|---|---|---|
| Modelo | `Field` + `TypeField` + `z` | Máscara de bits `Terrain` | `int` 0..4 → lógico 0/1 + malla | `int` 0/1 |
| Estrategia | *Flood-fill* DFS con tipo i.i.d. | Sectores de 2-4 + distribución + alisado | Núcleos de montaña + caminos + río | Ruido + engorde |
| Jugabilidad garantizada | No | No | **Sí** (zonas de despliegue libres y 1-4 caminos) | No |
| Salida usable | Sí (ruido) | **No** (matriz vacía, TODO) | Sí, pero no conectada | Sí |
| Semilla | `currentTimeMillis` | `currentTimeMillis` por llamada | `new Random()` | — |
| Uso real | **Multijugador** (host, 17×17) | Ninguno | Ninguno | Demo |

**Contradicción resuelta:** [[ANA-D]] afirma que `SimpleMapGenerator` nunca se invoca, mientras que [[ANA-B]] y [[ANA-C]] dicen que el host genera el mapa con él. El código confirma lo segundo:
- `GameBuilderServer.sendingMap()` crea un `BattelField` de 17×17 y llama a `SimpleMapGenerator` (`GameBuilderServer.java:150-153`);
- `GameBuilderOnePlayer` también lo usa (`:134-135`), pero ese camino de escaramuza es inaccesible ([[ANA-008]]).

Lo que sí es cierto es que `BattelField.generateBattelField` solo se llama desde ahí.

### 5.1 `SimpleMapGenerator`

El terreno resulta prácticamente uniforme: ≈1/3 de cada tipo, porque la probabilidad de heredar el tipo del vecino es 0.001 y parece invertida. La recursión DFS puede provocar `StackOverflowError` en mapas grandes (inferido). Su verificador es inoperante porque `isBlock()` siempre es falso.

### 5.2 `SectorMapGenerator`

Coloca los sectores en diagonal (`xp+=5; yp+=5`), lo que produce solapes y huecos. `getBattelfield()` devuelve una matriz vacía. Su idea aprovechable es la de **decoradores**: "casa precedida de camino" y "camino conectado".

### 5.3 MapTools: el algoritmo de referencia

Autor: Juan José Sánchez. Códigos: `GROUND=0, MOUNTAIN=1, PATH=2, WATER=3, BRIDGE=4`. Pseudocódigo resumido de `MapGenerator.java:63-609`:

```
generateNewMap(sx, sy):
    L = generateLogicMap(sx, sy)
    M = malla: MOUNTAIN/WATER/BRIDGE se mantienen, el resto → GROUND
    L = lógico: MOUNTAIN|WATER → 1 (bloqueado), el resto → 0
    return MapEntity(L, M, superficie=[] /*sin implementar*/, objetos=[] /*sin implementar*/)

generateLogicMap(sx, sy):
    nM = aleatorio en [10 %, 50 %) de sx·sy                 # casillas de montaña
    generateMountainsGroup(L, nM)
    checkAvaiablePaths(L)
    generateRivers(L)

generateMountainsGroup(L, nM):
    g = aleatorio en [10 %, 20 %) de casillas, con g < nM  # núcleos
    repetir g veces: centro aleatorio → MOUNTAIN
    mientras queden centros:
        n = parte aleatoria de nM ; c = sacar un centro ; r = n/2
        mientras n > 0: rellenar anillos crecientes alrededor de c con MOUNTAIN ; r++
    rellenar huecos: si los vecinos izq+der o arriba+abajo son MOUNTAIN → MOUNTAIN
    si el mapa es cuadrado: reflejar por la antidiagonal ; 50 %: rotar 180º

checkAvaiablePaths(L):
    filas x ∈ {0,1} y {sx-2, sx-1} → PATH                  # zonas de despliegue
    k = 1..4 caminos: generatePath(L)                       # escalera de x=0 a x=sx-1

generatePath(L):
    y0, y1 aleatorios ; secciones = max(1, |y1-y0|)
    avanzar en x por secciones, subiendo o bajando 1 en y en cada sección
    añadir el punto (a.x, b.y) en cada escalón → conectividad de 4 vecinos

generateRivers(L):
    con probabilidad 30 %: x = aleatorio en [2, sx-3]       # fuera de las zonas de despliegue
        para cada y: si (x,y) está en un camino y no hay puente adyacente → BRIDGE
                     en otro caso → WATER
        para cada puente: si (x±1, y) es MOUNTAIN → GROUND
```

Defectos:
- NPE si `sizeY > sizeX`;
- la "rotación 90º" es en realidad una reflexión;
- no hay verificación global de conectividad después de colocar el río (inferido).

Dirección para [[REQ-052]]: partir de este algoritmo y añadir semilla, verificación BFS entre zonas de despliegue, simetría opcional y decoradores como pasada posterior.

## 6. Auto-tiling por cuadrantes

`TerrainTextureHelper` se aplica a las casillas del material secundario. Cada casilla se divide en 4 cuadrantes. Según los vecinos ortogonales y diagonales se elige un sufijo de textura: 0..3 para los bordes, 4..7 para las esquinas interiores, 8..11 para las esquinas exteriores y −1 cuando no hay transición. Cada material secundario necesita **13 texturas**. El método equivale a *marching squares* sobre 2 materiales y es portable, o se puede sustituir por los *terrain sets* de Tiled. Tabla completa en [[ANA-D]] §4.6.

## 7. Resumen para la reimplementación

| Original | Dirección |
|---|---|
| 3 taxonomías de terreno; solo cuenta el coste de paso | Terreno en datos con propiedades explícitas ([[REQ-050]]) |
| Mapas `.properties` cuadrados, sin zonas de despliegue | Tiled con capas y zonas de despliegue ([[REQ-051]], [[REQ-034]]) |
| Generadores sin semilla ni verificación | Generador basado en MapTools, con semilla y BFS ([[REQ-052]]) |
| Ejes contradictorios entre el cliente y el 3D | Sistema de coordenadas único documentado ([[DEC-010]]) |
| Sin línea de visión ni bloqueo | Decisión explícita ([[DEC-010]]) |
