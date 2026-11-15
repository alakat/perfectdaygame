---
id: ANA-D
type: doc
title: Análisis D — Motores gráficos, generación de mapas y herramientas de mapas
status: vigente
tags: [ingenieria-inversa, motor-grafico, jpct, mapas, procedural, assets]
relations:
  related: [ANA-A, ANA-B, ANA-C, ANA-000, ANA-003, ANA-010, ANA-011]
---

# Análisis D — Motores gráficos, generación de mapas y herramientas de mapas (PerfectDay, 2015)

Alcance leído fichero a fichero (sin muestreo): `PerfectDay_IEngine/**`, `PerfectDay_IEngine3D/**`, `PerfectDay_MapTools/**`, `MapGenerator/**` (incl. test), `PerfectDay_Client/.../model/battelfield/**`, y todos los assets gráficos fuera de `target/`. Lecturas puntuales fuera de alcance solo para contrastar (se citan).

Convención de rutas (prefijos):

| Prefijo | Ruta real |
|---|---|
| `IE/` | `PerfectDayGame/PerfectDay_IEngine/src/main/java/org/perfectday/interfaz/` |
| `E3D/` | `PerfectDayGame/PerfectDay_IEngine3D/src/main/java/engine3D/` |
| `E3DMain` | `PerfectDayGame/PerfectDay_IEngine3D/src/main/java/Main.java` |
| `MT/` | `PerfectDayGame/PerfectDay_MapTools/src/main/java/mapTools/` |
| `MG/` | `MapGenerator/src/main/java/es/bitonfire/perfectday/battlefield/generator/sector/` |
| `CL/` | `PerfectDay_Client/src/main/java/org/perfectday/logicengine/model/battelfield/` |

Las afirmaciones no verificables directamente en el código se marcan **(inferido)**.

---

## 1. Resumen

- **El juego que realmente se ejecuta NO usa el motor 3D.** La partida se pinta con un motor 2D Swing "dummy" del cliente (`GraphicsEngine` / `JBattelField`, casillas de 30 px de colores planos; `PerfectDay_Client/.../main/dummyengine/GraphicsEngine.java:22`, `.../dummyengine/model/JBattelField.java:53,135-140`). La pasarela 3D (`GatewayEngine3D`) no tiene ninguna referencia desde el resto del código (grep sin usos fuera de `PerfectDay_IEngine`).
- **Motor 3D = jPCT (com.threed.jpct) sobre LWJGL 2.x / OpenGL**, embebido en un `Canvas` AWT. Ni jPCT ni LWJGL están declarados en ningún `pom.xml` y no hay jars en el árbol → los módulos `IEngine` e `IEngine3D` **no compilan tal cual** (inferido: nunca se construyeron con Maven; no tienen `target/`).
- **No existe ningún asset 3D en el repositorio**: faltan los directorios `textures/` y `models/` que el motor carga (`ground.3ds`, `mSignal.3DS`, `stShadow.3ds`, `Tris.md2`, `grass.png`, `rock0..11.png`, `cell.gif`, `numbers.jpg`, `tris.jpg`). El motor 3D es un **prototipo técnico** (demo `Main` con un ogro MD2 de prueba sobre terreno aleatorio 12×12).
- **Hay 4 generadores/cargadores de mapa, ninguno integrado en el flujo real:**
  1. `SimpleMapGenerator` (cliente): flood-fill recursivo con tipo aleatorio uniforme; nunca se invoca.
  2. `SectorMapGenerator` (módulo `MapGenerator`): sectores + funciones de distribución + "alisado"; `getBattelfield()` devuelve una matriz vacía (`TODO`).
  3. `mapTools.MapGenerator` (MapTools): montañas agrupadas, caminos garantizados entre zonas de despliegue, río con puentes; capas de superficie y objetos sin implementar.
  4. Cargador Mappy de 3 capas (`DiskLoader.LoadMapArchive`) en el motor 3D; desconectado.
  El mapa real sale de ficheros `.properties` de misión 10×10 hechos a mano (las 3 misiones comparten el mismo mapa) cargados por `BattleFieldQuest` (DashBoard).
- **Terreno de juego efectivo**: solo 3 tipos (`GRASS`, `TREE`, `ROCK`). Efecto único: coste de paso (ROCK=3, resto=1). El bloqueo de línea de visión está desactivado (`isBlock()` siempre `false`). La altura `z` existe en el modelo pero no la usa ninguna regla ni el render.
- **Contrato motor↔lógica** (`GatewayEngine3D`, 12 operaciones) es reutilizable como idea (eventos de dominio → animaciones encoladas), pero está acoplado a clases de dominio (`Mini`, `Field`), al singleton `Game` y expone el motor concreto (`getEngine3D()`).
- **Aporte valioso a conservar**: la **cola de animaciones con modo bloqueante/no bloqueante** (`AnimationStack` + `Engine3D.actualizeAnimationActions`), el **auto-tiling por cuadrantes** (`TerrainTextureHelper`) y el **algoritmo de MapTools** (zonas de despliegue + caminos garantizados + río con puentes).
- **Assets reutilizables**: casi nada. 6 hojas de sprite son el mismo fichero duplicado (estilo chibi tipo RPG Maker, riesgo de licencia (inferido)), iconos 20×20 de estilo RPG Maker (inferido), 3 fondos vectoriales 1280×720 y placeholders.

---

## 2. Contrato del motor gráfico (IEngine)

### 2.1 Interfaz `GatewayEngine3D` (`IE/GatewayEngine3D.java`)

| Operación | Línea | Semántica (doc + implementación) |
|---|---|---|
| `init(List<Mini> army1, List<Mini> army2)` | 28 | Crea terreno desde `Game.getGame().getBattelField()` e inserta un personaje animado por mini. |
| `movedMini(Mini, Field ini, Field end)` | 37 | Encola animación "correr" (loop, no bloqueante), N pasos de movimiento por dirección y vuelta a "idle". |
| `atack(Mini, boolean primaryAtack)` | 39 | Encola animación de ataque 1 o 2 (bloqueante). |
| `action(Mini)` | 41 | Animación genérica de acción (bloqueante). |
| `death(Mini)` | 43 | Animación de muerte (bloqueante). |
| `support(Mini)` | 45 | Animación de "apoyo" (bloqueante según `MODE_NOT_LOOP`; el comentario dice lo contrario, `IE/impl/GatewayEngine3DImpl.java:211-215`). |
| `activated(Mini, Field, List<Field> accesible)` | 54 | Marca mini seleccionado + casillas alcanzables. |
| `showtargets(List<Field>)` | 60 | Pinta "señales" en casillas. |
| `selectedMini(Mini, Field)` | 66 | Señal sobre la casilla del mini (pila de activación). |
| `deactivated(...)`, `hidetargets(...)`, `deselectedMini(...)` | 72-76 | Inversas, añadidas después ("//añadido"). |
| `getEngine3D()` | 78 | **Fuga de abstracción**: devuelve el motor concreto. |

Ausencias relevantes para el nuevo contrato: no hay entrada (clic en casilla/mini → lógica), ni notificación de fin de animación, ni HUD/mensajes, ni cámara, ni carga/descarga de batalla, ni identificadores estables independientes de `Mini`.

### 2.2 Desacoplamiento real

- **Dirección única lógica → vista**: la lógica llama a la pasarela; la pasarela traduce a órdenes del motor (`HandlEngine`, `AnimationStack`). El motor nunca llama a la lógica. Los clics se registran (`MouseListenerEngine3D.mouseClicked` solo imprime "click", `E3D/MouseListenerEngine3D.java:145-147`), y la casilla bajo el ratón se calcula (`HandlEngine.getMouseInCellCoord`, `E3D/HandlEngine.java:456-460`) pero nadie la consume.
- **Asíncrono por cola**: las operaciones de la pasarela no esperan; encolan `LittleAction` y el hilo del motor las consume (ver §3.4). Esto es correcto conceptualmente (la lógica no se bloquea por la animación).
- **Acoplamientos indebidos**: `GatewayEngine3DImpl` importa `Game` (singleton de lógica) para leer el campo de batalla (`IE/impl/GatewayEngine3DImpl.java:94,103,220-227`); la interfaz expone `engine3D.Engine3D` (`IE/GatewayEngine3D.java:8,78`) y tipos de dominio `Mini`/`Field`.
- **Identidad visual** = `""+mini.getId()` como nombre en el mundo (`IE/impl/GatewayEngine3DImpl.java:98,116`). Modelo = `MiniType + ".md2"`, textura = `MiniType + ".JPG"` (`:307-325`).
- **Coordenadas**: casilla `(x,y)` → mundo `(x, -0.15, y)`; 1 unidad = 1 casilla; eje Y del motor invertido (negativo = arriba) (`:282-289`). La altura `Field.z` se ignora.

### 2.3 Diagrama

```mermaid
classDiagram
    direction LR
    class GatewayEngine3D {
      <<interface>>
      +init(army1: List~Mini~, army2: List~Mini~)
      +movedMini(mini: Mini, ini: Field, end: Field)
      +atack(mini: Mini, primaryAtack: boolean)
      +action(mini: Mini)
      +death(mini: Mini)
      +support(mini: Mini)
      +activated(mini: Mini, field: Field, accesible: List~Field~)
      +deactivated(mini: Mini, field: Field, accesible: List~Field~)
      +showtargets(accesible: List~Field~)
      +hidetargets(accesible: List~Field~)
      +selectedMini(mini: Mini, field: Field)
      +deselectedMini(mini: Mini, field: Field)
      +getEngine3D() Engine3D
    }
    class GatewayEngine3DImpl {
      -engine: Engine3D
      +ANIMATION_IDLE=0 ANIMATION_DEATH_MINI=1
      +ANIMATION_ACTACK_1=2 ANIMATION_ACTACK_2=3
      +ANIMATION_SUPPORT=4 ANIMATION_ACTION=5 ANIMATION_RUN=6
      -createTerrain()
      -generateHalmitonRoad(ini, end) int[]  «NO IMPLEMENTADO»
      -generatePosition(f) SimpleVector
    }
    class Engine3D {
      <<Thread>>
      -world: World
      -buffer: FrameBuffer
      +getHandlEngine() HandlEngine
      +getAnimationStack() AnimationStack
      +getDiskLoader() DiskLoader
      +getCanvas() Canvas
      +setRenderizar(bool)
      +destroyEngine3D()
    }
    class HandlEngine {
      +createNewTerrain(maxPoly)
      +generateNewTerrainMap(map, models, textures, objs)
      +insertTerrainToWorld(name)
      +insertNewAnimatedCharacterInWorld(key, tex, name, pos, angle, axis)
      +insertNewSignal(model, name, tex, blending, x, y)
      +removeSignal(name)
      +jointStaticShadow(...)
      +getMouseInCellCoord() int[2]
    }
    class AnimationStack {
      +addAnimationActionToStack(name, seq, mode)
      +addMoveActionToStack(name, dir, rotSpeed, movSpeed)
    }
    class Game { <<singleton lógica>> }
    class Mini { <<dominio>> }
    class Field { <<dominio>> }
    GatewayEngine3D <|.. GatewayEngine3DImpl
    GatewayEngine3DImpl --> Engine3D
    GatewayEngine3DImpl ..> Game : lee BattelField
    GatewayEngine3D ..> Mini
    GatewayEngine3D ..> Field
    Engine3D *-- HandlEngine
    Engine3D *-- AnimationStack
```

### 2.4 Contrato paralelo del cliente 2D (fuera de alcance, para comparar)

El cliente tiene su propia interfaz `GraphicsEngine` (`PerfectDay_Client/src/main/java/org/perfectday/main/dummyengine/GraphicsEngine.java:22-68`) con operaciones orientadas a UI (`addMiniAccess`, `activateMini`, `desactivateMini`, `proccessCommand(List<Command>)`, `showInfoCombat`, `showError`, `showTextMessage`, `redraw`, `getTurnCost/getUnitTime`). Es la que usa el juego real. Los dos contratos **no son coherentes entre sí** (uno basado en animaciones, otro en comandos + repintado). La reimplementación debe unificarlos (ver §10).

---

## 3. Motor 3D (`PerfectDay_IEngine3D`)

### 3.1 Librería y versión

- **jPCT** (`com.threed.jpct.*`, `com.threed.jpct.util.*`): `World`, `FrameBuffer`, `TextureManager`, `Object3D`, `Loader.load3DS/loadMD2`, `Interact2D`, `ShadowHelper`, `Projector`, `TextureInfo`, `IPaintListener` (`E3D/Engine3D.java:3-4,105-127`; `E3D/ObjectManager.java:41,121`; `E3D/PaintListener.java:5`).
- Versión **jPCT 1.x desktop, ~1.17–1.20 (2008-2010) (inferido)** por la API usada: `FrameBuffer.enableGLCanvasRenderer()` sin argumentos (`E3D/Engine3D.java:236`), `buffer.optimizeBufferAccess()` (`:272`), `World.setDefaultThread` (`:270`), `Config.glShadowZBias` (`:220`), `ShadowHelper(world, buffer, projector, size)` (`:224-228`).
- **LWJGL 2.x** (inferido): import de `org.lwjgl.input.Mouse` y `org.lwjgl.util.Timer` sin uso (`E3D/Engine3D.java:17-18`); el canvas GL de jPCT 1.x es `AWTGLCanvas` de LWJGL 2.
- **No** es jMonkeyEngine ni Java3D.
- Renderer software deshabilitado: solo OpenGL (`E3D/Engine3D.java:214`).
- Formatos: **3DS** (estáticos, una sola pieza: `objects[0]`, `E3D/ObjectManager.java:41-43`) y **MD2** (Quake II, animados, `E3D/ObjectManager.java:121`). Texturas: cualquier formato que lea jPCT (png/jpg/gif); nombres se guardan **en MAYÚSCULAS** (`E3D/HandlEngine.java:134-135`).

### 3.2 Arquitectura interna

| Clase | Rol |
|---|---|
| `Engine3D` (`E3D/Engine3D.java`) | `Thread` de render. Crea `World`, `FrameBuffer`, canvas GL, gestores. Bucle: mover cámara, `renderScene`, picking, animar, consumir cola, dormir para ~FPS objetivo (`:301-374`). |
| `HandlEngine` | Fachada pública del motor (terreno, objetos, señales, luces, sombras, ratón). |
| `HandlObj` | Registro por nombre (Hashtables en MAYÚSCULAS) de terreno, estáticos, animados, personajes y señales; nombre↔objeto para picking. |
| `ObjectManager` | Caché de mallas cargadas de disco; entrega copias clonadas. |
| `DiskLoader` | Carga directorios de texturas/modelos y mapas Mappy. |
| `TerrainObject3D` | Construye el terreno como **una sola malla** fusionando 4 *tiles* por casilla; mantiene tabla polígono→casilla para picking. |
| `TerrainTextureHelper` | Auto-tiling de transiciones (§4.6). |
| `AnimatedObject3D` / `Character3D` | Animación MD2 por keyframes + desplazamiento por casillas en 8 direcciones con giro suave. |
| `AnimationStack` / `LittleAction` | Cola FIFO global de órdenes de animación/movimiento. |
| `Trooper` | Escuadra de 1-6 soldados con formaciones (no usada; comentada en `E3DMain:156-159`). |
| `MouseListenerEngine3D` | Control de cámara con ratón. |
| `PaintListener`, `EngineLog`, `MathToy` | FPS, log a `eLog.txt`, aritmética de ángulos. |

### 3.3 Qué renderiza

- **Terreno**: matriz `int[][]` con códigos **0 = base** (`terrainModels[0]`, textura `terrainTextures[0]`) y **1 = secundaria** (`[1]`); cualquier otro valor **no genera celda (agujero)** (`E3D/TerrainObject3D.java:76-89`). Cada casilla = 4 copias del modelo `ground.3ds` desplazadas ±0.25 (inferido: tile de 0.5×0.5) (`:221-232`). Textura de rejilla (`cell.gif`, última del array) añadida en modo `MODE_ADD` como 2ª capa (`:145-147`). Mapeo usado por la pasarela: `GRASS→0`, `TREE→0`, `ROCK→1` (los árboles no se representan) (`IE/impl/GatewayEngine3DImpl.java:230-237`).
- **Personajes animados MD2** con textura, escala de carga configurable (`Tris.md2` a 0.005, `E3DMain:36`).
- **Señales** (`mSignal.3DS` + `celda.GIF` con transparencia): marcadores de casilla y cursor 3D giratorio (`E3D/Engine3D.java:80-82,324-329`).
- **Sombras**: `NO_SHADOWS`, `STATIC_SHADOWS` (blob: malla `stShadow.3ds` hija del personaje, `E3D/HandlEngine.java:328-349`) o dinámicas por *shadow map* 256/512/1024 con `ShadowHelper`+`Projector` (`E3D/Engine3D.java:217-234,289-297,444-458`). La pasarela usa `NO_SHADOWS` "hasta hablar con los modeladores" (`IE/impl/GatewayEngine3DImpl.java:45-47`).
- Luz ambiente máxima (255,255,255) (`E3D/Engine3D.java:205`); luces puntuales opcionales (`E3D/HandlEngine.java:142-149`, no usado).
- HUD de depuración: FPS, triángulos, casilla bajo ratón, ID polígono/objeto pintados con una textura de dígitos 5×9 px (`E3D/Engine3D.java:475-490,531-552`).
- Resolución fija **640×480 a 35 FPS** (`IE/impl/GatewayEngine3DImpl.java:47`; `E3DMain:28`). Fondo gris.

### 3.4 Cola de animaciones (concepto clave)

`LittleAction(name, action, value1, value2, value3, value4)` (`E3D/LittleAction.java:14-23`):

- `ACTION_ANIMATE_CHARACTER` (21): `value1`=secuencia MD2, `value2`=modo.
- `ACTION_MOVE_CHARACTER` (20): `value1`=dirección (1..8), `value3`=velocidad de giro, `value4`=velocidad de avance.

Modos (`E3D/Engine3D.java:70-73`): `MODE_NOT_LOOP`(0, bloquea hasta terminar la secuencia), `MODE_NOT_LOOP_NOT_WAIT`(1), `MODE_LOOP`(2, bloquea un ciclo), `MODE_LOOP_NOT_WAIT`(3, no bloquea).

Algoritmo por frame (`E3D/Engine3D.java:553-635`):

```
si ultimo == null o (ultimo no hace animación primaria y no se mueve):
    si cola no vacía:
        a = cola.primero()
        si a.tipo == ANIMAR:  fijar secuencia según modo (los *_NOT_WAIT no marcan "primaria")
        si a.tipo == MOVER:   si personaje no se mueve → setNewDestiny(dir, giro, velocidad)
        ultimo = personaje(a.nombre)
        cola.quitarPrimero()
```

Es **una única cola global y serializada**: dos minis nunca se animan "en paralelo" salvo con modos `*_NOT_WAIT`. Velocidades **dependientes del frame-rate** (no delta-time): `animationSpeed=0.01` por frame (`:97,331-332`) y avance 0.025 unidades/frame (`SPEED_RUN`, `:85`) → ~40 frames/casilla ≈ 1,1 s a 35 FPS (inferido).

### 3.5 Movimiento de personajes (`E3D/Character3D.java`)

- Direcciones **1..8** = N, NE, E, SE, S, SO, O, NO con desplazamiento (±1 en x/z) y orientación 90, 45, 0, 315, 270, 225, 180, 135 grados (`:189-245`). Fuera de 1..8 la orden se **ignora en silencio** (`:189`).
- Giro por el camino más corto (`MathToy.rotLikeClock`, `E3D/MathToy.java:15-53`) con velocidad repartida para que 90° y 180° tarden lo mismo (`:257-283`).
- Llegada por comparación de coordenadas según cuadrante y "snap" final a destino y ángulo exactos (`:62-122`).

### 3.6 Cámara y controles

- Posición inicial `(5,-7,0)` mirando a `(5,0,5)` (`E3D/Engine3D.java:138-145`): perspectiva 3/4 con pitch ≈ 54° (atan 7/5) (inferido), no cenital ni isométrica pura.
- **Botón derecho + arrastrar**: desplaza la cámara en el plano (0.15/evento) limitada al tamaño del terreno (`E3D/MouseListenerEngine3D.java:99-124`; `E3D/Engine3D.java:728-759`).
- **Izquierdo + derecho + arrastrar**: órbita alrededor del punto mirado, 2°/evento (`E3D/MouseListenerEngine3D.java:125-130`; `E3D/Engine3D.java:796-824`).
- **Rueda**: sube/baja la cámara 0.75 (zoom por altura) (`E3D/MouseListenerEngine3D.java:195-209`; `E3D/Engine3D.java:773-786`).
- **Picking**: rayo `Interact2D.reproject2D3D` + `pickPolygon` → ID polígono → casilla mediante búsqueda lineal en `listCellInfo` (primer polígono de cada casilla) (`E3D/Engine3D.java:498-530`; `E3D/TerrainObject3D.java:260-305`).
- Teclado solo en la demo: flechas/numpad para mover el ogro (`E3DMain:183-206`) — **no funciona** (ver §9, B-3).

### 3.7 Estado de completitud

| Funcionalidad | Estado |
|---|---|
| Render terreno 2 materiales + rejilla + transiciones | Implementado (sin assets) |
| Personajes MD2 animados, cola de animaciones | Implementado, con bugs de constantes |
| Movimiento por casillas en 8 direcciones | Implementado en motor; la pasarela no puede usarlo (`generateHalmitonRoad` lanza `UnsupportedOperationException`, `IE/impl/GatewayEngine3DImpl.java:257-262`) |
| Selección/marcado de casillas (señales) | Roto: las señales se crean invisibles en el origen (B-5) |
| Picking de casilla bajo ratón | Implementado; sin consumidor |
| Ejército 1 | Comentado, nunca se inserta (`IE/impl/GatewayEngine3DImpl.java:102-109`) |
| Orientación inicial por bando | Dummy (`:250-255,269-274`) |
| Árboles, decorados, capas Mappy 2 y 3 | No implementado |
| Sombras dinámicas | Implementado, desactivado |
| Integración en ventana del juego | Ausente (solo `E3DMain` añade el canvas a un `JFrame`) |

Conclusión: **prototipo técnico ~40 % (inferido)**, nunca integrado ni empaquetado.

---

## 4. Generación de mapas (pseudocódigo)

### 4.1 `SimpleMapGenerator` (cliente) — `CL/generator/simple/SimpleMapGenerator.java`

Parámetros: `CHANGE_TYPE_PROBABILITY = 0.001` (`:21`), `MAX_HEIGHT = 3` (`:22`). Tipos: `TypeField {GRASS, TREE, ROCK}` (`CL/TypeField.java:12-16`).

```
generar(xlen, ylen):
    campo = matriz xlen×ylen vacía
    rellenar(xlen/2, ylen/2, GRASS)                  # :68-73 (el tipo aleatorio de :71 se descarta)
    SimpleBattelFieldVerifier(campo).verifier()       # :74-76
    return campo

rellenar(x, y, tipoVecino):                           # :45-66, recursivo (DFS)
    si rand() < 0.001: tipo = tipoVecino              # "heredar" del vecino
    si no:             tipo = uniforme({GRASS,TREE,ROCK})
    campo[x][y] = Field(x, y, z = rand()*3, tipo)
    para cada vecino 4-conexo (O, E, S, N) dentro de límites y aún vacío:
        rellenar(vecino, tipo)
```

Resultado real: terreno **i.i.d. uniforme** (≈1/3 de cada tipo) — la probabilidad de herencia parece invertida (inferido: se quería `1-0.001`). Recursión con profundidad hasta `xlen*ylen` → `StackOverflowError` en mapas grandes (inferido, ~>100×100 con pila por defecto).

Verificador (`CL/generator/simple/SimpleBattelFieldVerifier.java`): pretende romper grupos de casillas bloqueantes convirtiendo a GRASS las casillas con ≥2 vecinos bloqueados del grupo (`:97-118`). Es **inoperante**: `Field.isBlock()` siempre devuelve `false` (`CL/Field.java:158-161`).

Uso: **ninguno**. `BattelField.generateBattelField(MapGenerator)` (`CL/BattelField.java:184-186`) no se llama en todo el código.

### 4.2 `SectorMapGenerator` (módulo `MapGenerator`) — `MG/SectorMapGenerator.java`

Hipótesis de diseño (javadoc `:20-28`): mapa dividido en sectores; rango de obstáculos por sector; conjunto de obstáculos y de terrenos con prioridades; función de distribución; "alisado".

Modelo de terreno: **máscara de bits** `Terrain` (`CL/generator/Terrain.java:15-26`): byte bajo = tipo de suelo, byte alto = obstáculo; una casilla = `suelo | obstáculo`.

Parámetros: `MIN_SECTOR_LEN=2`, `MAX_SECTOR_LEN=5` (`:33-34`); tamaño `xlen×ylen`; `terrains` y `obstacules` (`Set<PriorityTerrain>`: terreno + probabilidad); dos `DistributionFunction`; `terrainFiller`, `terrainTypeMandatory`, `terrainObstaculeMandatory`, `connectionTerrain`; `xOffset`, `yOffset` (borde de relleno).

```
generateSectors():                                    # :107-121
    px = 0
    mientras px < xlen:
        py = 0
        mientras py < ylen:
            sx = tamañoAleatorio(); sy = tamañoAleatorio()   # 2..4 (nextInt(5) excluye 5) :226-232
            sectores.add(Sector(sx, sy))                      # celdas = NULL_TERRAIN
            py += sy
        px += MAX_SECTOR_LEN

getBattelfield():                                     # :80-102
    para cada sector:
        sector.distributeObstacules(obstacules, fObst)        # Sector.java:95-105
        sector.distributeTerrainType(terrains, fTipo)         # Sector.java:112-126
        fObst.reset(); fTipo.reset()
    mapa = fuzzyMap(filler, obstObligatorio, tipoObligatorio, conexion, xOff, yOff)
    return Field[xlen][ylen] VACÍO                    # TODO :100 — no convierte Terrain→Field

distributeObstacules(set, f):
    d = f.generateDistribution()
    para i<sx, j<sy: si d[i][j] > 0: celda |= elegirPorPrioridad(set, rand())

distributeTerrainType(set, f):
    d = f.generateDistribution()
    para i<sx, j<sy:
        t = (d[i][j]==0) ? elegirPorPrioridad(set, rand()) : terrenoDeMaxPrioridad(set)
        celda |= t

elegirPorPrioridad(set, r):                           # PriorityTerrain.java:28-39
    acumulado = 0
    para cada (terreno, p) en set (orden de HashSet):
        acumulado += p; si r <= acumulado: return terreno
    return NULL_TERRAIN

fuzzyMap(filler, obstOblig, tipoOblig, conexion, xOff, yOff):   # :256-362
    R = matriz (xlen+2·xOff)×(ylen+2·yOff) llena de filler
    xp = yp = 0
    para cada sector:                                  # colocación DIAGONAL (bug B-12)
        copiar sector en R[xp+xOff][yp+yOff]
        xp += 5; yp += 5; si xp>=xlen: xp=0; si yp>=ylen: yp=0
    L = max(xlen, ylen)
    si obstOblig != null:                              # "embellecer": p.ej. casa precedida de camino
        para k en 0..L-1, para i<min(k,|R|), j<min(k,|R0|):
            si R[i][j] tiene obstOblig:
                si R[i+1][j] sin obstáculo: R[i+1][j] = tipoOblig
                si no, si R[i][j+1] sin obstáculo: R[i][j+1] = tipoOblig
    si conexion != null:                               # conectar caminos
        para k, i, j igual que arriba:
            si tipo(R[i][j]) contiene conexion:
                si ni R[i-1][j] ni R[i][j-1] son conexion (y no es borde):
                    R[i-1][j] o R[i][j-1] = conexion   (50/50)
                si ni R[i+1][j] ni R[i][j+1] son conexion (y no es borde):
                    R[i+1][j] o R[i][j+1] = conexion   (50/50)
    return R
```

Funciones de distribución (`MG/model/`): matriz `data[x][y]` de 0/1.

- `RandomDistributionFuction(x,y,max)` (`RandomDistributionFuction.java:20-36`): recorre la matriz marcando con p=0.5 hasta alcanzar `max` unos (bucle infinito si `max > x·y`).
- `LineDistributionFunction(x,y,max)` (`LineDistributionFunction.java:31-88`): desde el centro, elige 1 de 6 patrones: 4 "esquinas" (L hacia NE/NO/SE/SO), línea vertical u horizontal completas. `max` se ignora.

Configuración de ejemplo "patrón poblado" del test (`MapGenerator/src/test/java/es/bitonfire/perfectday/TestSectorMapGenerator.java:191-237`): mapa 10×12, obstáculos {STONE_HOUSE 0.3, WOOD_HOUSE 0.7} distribuidos en línea (max 3), terrenos {PLAIN 0.5, ROAD 0.2, GRASS 0.3} aleatorios (max 9), filler GRASS, casa de piedra precedida de ROAD, ROAD conectado, offset 2. Los tests **no tienen ninguna aserción**: solo imprimen ASCII.

### 4.3 `mapTools.MapGenerator` (MapTools) — `MT/MapGenerator.java`

Autor distinto (Juan José Sánchez Álvarez, `:8-9`). Códigos: `GROUND=0, MOUNTAIN=1, PATH=2, WATER=3, BRIDGE=4` (`:27-31`); mapa lógico final binario `LOGIC_NON_BLOQUED=0 / LOGIC_BLOQUED=1` (`:24-25`).

Parámetros (`:33-43`): montañas 10–50 % de casillas; grupos 10–20 % de casillas; probabilidad de río 30 %; caminos 1..4 (`nextInt(5)` sin 0); zona de despliegue = 2 filas en cada extremo del eje X.

```
generateNewMap(sx, sy):                               # :63-95, con estado de progreso ESTATE_x_7
    L = generateLogicMap(sx, sy)
    M = generateViableMeshMap(L)       # copia: MOUNTAIN/WATER/BRIDGE se mantienen, resto→GROUND :530-565
    L = getAdaptedLogicMap(M)          # MOUNTAIN|WATER → 1, resto → 0 :566-585
    superficie = []                    # "A IMPLEMENTAR" :586-595
    objetos    = []                    # "A IMPLEMENTAR" :596-609
    return MapEntity(L, M, superficie, objetos)

generateLogicMap(sx, sy):                             # :102-126
    nM = aleatorio en [10 %, 50 %) de sx·sy           # reintenta hasta >= mínimo
    L = generateMountainsGroup(L0, nM)
    checkAvaiablePaths(L)
    generateRivers(L)
    return L

generateMountainsGroup(L, nM):                        # :127-292
    g = aleatorio en [10 %, 20 %) de casillas, con g < nM (máx. 30 intentos)
    si nM > g:
        repetir g veces: centro aleatorio (x<sx-1, y<sy-1) → MOUNTAIN; nM--
        mientras queden centros:
            mix = rand(g) (0→1); porCentro = max(nM/mix, nM si 0)
            n = rand(porCentro); nM -= n
            c = sacar centro aleatorio
            r = n/2
            mientras n > 0:                            # anillos crecientes alrededor del centro
                para dx en [-r, r), dy en [-r, r): si dentro y GROUND → MOUNTAIN; n--
                r++
        rellenar huecos: si vecinos izq+der o arriba+abajo son MOUNTAIN → MOUNTAIN
        si mapa cuadrado: reflejar por la antidiagonal  (comentado como "rotar 90º")
        50 %: rotar 180º
    return L

checkAvaiablePaths(L):                                # :377-422
    filas x ∈ {0,1} y {sx-2, sx-1} → PATH (zonas de despliegue)
    k = 1..4 caminos; para cada uno: paths[i] = generatePath(L)

generatePath(L):                                      # :423-529  (camino en escalera de x=0 a x=sx-1)
    y0, y1 aleatorios; secciones = max(1, |y1-y0|); signo = sign(y1-y0)
    porSeccion = sx / secciones; resto = sx % secciones
    para s < secciones, p < porSeccion: punto (porSeccion·s + p, y0 + s·signo) → PATH
    añadir `resto` puntos avanzando en x con la última y
    para cada escalón (a.y != b.y): añadir punto (a.x, b.y) → PATH   # conectividad 4-vecinos
    return lista de puntos

generateRivers(L):                                    # :293-376
    si rand(100) <= 30:
        x = aleatorio en [2, sx-3]                      # fuera de zonas de despliegue
        para cada y: si (x,y) pertenece a algún camino:
                         si no hay puente en (x,y±1): BRIDGE  si no: WATER
                     si no: WATER
        para cada puente: si (x±1, y) es MOUNTAIN → GROUND
```

Salida de prueba: `MapTools.main` genera 20×20 e imprime el mapa lógico (`PerfectDayGame/PerfectDay_MapTools/src/main/java/MapTools.java:9-25`).

Notas: el río es una **línea recta perpendicular** al eje de avance de los bandos (inferido de que las zonas de despliegue están en los extremos de X y el río recorre todo Y con X fijo), forzando cruzar por puentes. No hay comprobación global de conectividad (BFS) tras colocar agua (inferido: un camino puede quedar cortado si un puente adyacente desplaza el paso, `:337-346`).

### 4.4 Mapa aleatorio de la demo 3D — `E3DMain:86-123`

```
map 12×12: celda = 0 si rand % 2 == 0 o % 3 == 0 o % 5 == 0, si no 1   # ≈ 27 % de "1" (inferido)
segunda pasada: para cada celda==1 no de borde: (x-1,y), (x,y-1), (x-1,y-1) = 1   # engorda manchas
```

### 4.5 Mapas de misión reales (fuera de alcance, contraste)

`PerfectDay_MinisDatabase/src/main/data/quest/<mision>/battlefield_<mision>.properties`: `battlefield.size=10,10` y `battlefield.row.N` con tokens `-` GRASS, `X/x` ROCK, `T` TREE, cargados por `BattleFieldQuest.loadBattlefield` con `z = 1` fijo (`PerfectDayGame/PerfectDay_DashBoard/src/main/java/org/perfectday/oneplayer/battleloaders/model/BattleFieldQuest.java:26-28,50-68`). Las tres misiones (tutorial, defensa, primer_contacto) tienen **el mismo mapa** simétrico con rocas, sin árboles.

### 4.6 Auto-tiling de transiciones (`E3D/TerrainTextureHelper.java`)

Solo para casillas **secundarias** (código 1). Cada casilla se divide en 4 cuadrantes `{SupIzq, SupDer, InfIzq, InfDer}` = tiles 0..3 (offsets `(-.25,+.25), (+.25,+.25), (-.25,-.25), (+.25,-.25)`, `E3D/TerrainObject3D.java:223-226`). Según la posición (esquina/borde/interior, `:73-133`) cada cuadrante usa un "sector" que mira vecinos:

| Sector | Vecinos consultados | Resultado (sufijo de textura) |
|---|---|---|
| S0 (arriba) | (x, y+1) | 2 si es base |
| S1 (derecha) | (x+1, y) | 3 si es base |
| S2 (abajo) | (x, y-1) | 0 si es base |
| S3 (izquierda) | (x-1, y) | 1 si es base |
| S4 (esq. sup-der) | (x,y+1),(x+1,y),(x+1,y+1) | 11 ambos base; 5 solo diagonal base; 2/3 uno de los ortogonales |
| S5 (esq. inf-der) | (x+1,y),(x,y-1),(x+1,y-1) | 8; 6; 0/3 |
| S6 (esq. inf-izq) | (x-1,y),(x,y-1),(x-1,y-1) | 9; 7; 0/1 |
| S7 (esq. sup-izq) | (x-1,y),(x,y+1),(x-1,y+1) | 10; 4; 2/1 |
| NONE (borde exterior) | — | -1 |

Textura final = `nombre + sufijo + extensión` (p. ej. `rock5.png`); `-1` = textura secundaria sin transición (`E3D/TerrainObject3D.java:117-133`). Requiere **13 texturas por material secundario**: base + 0..11 (4 bordes, 4 esquinas interiores, 4 esquinas exteriores). Es un auto-tiling por cuadrantes tipo "blob" reducido (inferido), equivalente a *marching squares* sobre 2 materiales.

### 4.7 Formato de mapa Mappy (`E3D/DiskLoader.java:83-226`)

Fichero de texto exportado por el editor **Mappy** (comentario `:147`, inferido: formato "array C" de Mappy). Primera línea con `[alto][ancho]`; 3 capas consecutivas (`MAX_LAYERS_IN_MAP=3`: terreno, texturas de adorno, objetos de adorno, `:14,85`) con filas tokenizadas por `]}, {[;`. Coincide con las 3 capas de `MapEntity` (`MT/MapEntity.java:16-19`). El código que lo consumía está comentado y llama a métodos que ya no existen (`E3DMain:131-145`).

### 4.8 Diferencias entre generadores

| Aspecto | SimpleMapGenerator (cliente) | SectorMapGenerator | mapTools.MapGenerator |
|---|---|---|---|
| Modelo de casilla | `Field` + `TypeField` (3 tipos) + `z` | `Terrain` bitmask (5 suelos + 4 obstáculos) | `int` 0..4 → lógico 0/1 + malla |
| Estrategia | Flood-fill DFS, tipo i.i.d. | Sectores 2-4 + distribución + alisado | Montañas por núcleos + caminos + río |
| Jugabilidad garantizada | No (verificador inoperante) | No | Sí: zonas de despliegue libres y 1-4 caminos entre bandos |
| Altura | Aleatoria 0-3 | No | No |
| Salida usable | Sí (`Field[][]`) | **No** (matriz vacía) | Sí (`int[][]`), no conectada al motor |
| Determinismo/semilla | `currentTimeMillis` | `currentTimeMillis` en cada llamada | `new Random()` |
| Integrado | No | No | No |

---

## 5. Terrenos y su efecto en juego

### 5.1 Tipos efectivos (`TypeField`, `CL/TypeField.java:12-16`)

| Tipo | Coste de paso (`CL/Field.java:88-95`) | Bloquea LdV (`CL/Field.java:158-161`) | Token misión | Color 2D (`JBattelField.java:135-140`) | Código 3D (`GatewayEngine3DImpl.java:230-237`) |
|---|---|---|---|---|---|
| GRASS | 1 | No | `-` | verde | 0 (grass) |
| TREE | 1 | No | `T` | verde claro (0.2,0.9,0.2) | 0 (grass; árbol no pintado) |
| ROCK | 3 | No (la regla `ROCK` está comentada) | `X`/`x` | gris | 1 (rock) |

- Movimiento: 4-vecinos N/S/E/O, suma de `getPassCost` de la casilla destino contra `mini.getMoviment()`; casilla ocupada por otro mini no es transitable (`PerfectDay_Client/.../logicengine/movement/MasterMovement.java:130-160`). Ninguna casilla es intransitable por terreno.
- Convención de ejes del cliente: **Norte = +x, Sur = -x, Oeste = +y, Este = -y** (`CL/BattelField.java:90-144`), distinta de la del motor 3D (N = +z). Inconsistencia a resolver.
- `Field.z` (altura) solo se usa en `toString` y en un log de la pasarela: **sin efecto en reglas ni render**.
- `Field.supports`: lista de "apoyos" aplicados a la casilla (zona de influencia), gestionados por `BattelField.applySupport/removeSupport` (`CL/BattelField.java:45-55,154-162`) — regla cubierta por otro analista.

### 5.2 Terrenos de `SectorMapGenerator` (bitmask, `CL/generator/Terrain.java:15-26`)

| Constante | Valor | Clase | Tag ASCII |
|---|---|---|---|
| GRASS | 0x0001 | suelo | G |
| PLAIN | 0x0002 | suelo | P |
| ROAD | 0x0004 | suelo | R |
| MONTAIN | 0x0008 | suelo | M |
| COBBLED | 0x0009 | suelo (**no es un bit propio**: = GRASS\|MONTAIN) | C |
| WOOD_HOUSE | 0x0100 | obstáculo | [WH] |
| STONE_HOUSE | 0x0200 | obstáculo | [SH] |
| ROCK | 0x0400 | obstáculo | [K] |
| TREE | 0x8000 | obstáculo | [T] |
| NULL_TERRAIN | 0 | — | N |

Sin propiedades de juego asociadas (coste, bloqueo, cobertura): **solo taxonomía**. No hay mapeo `Terrain → TypeField`.

### 5.3 Terrenos de MapTools

GROUND (transitable), MOUNTAIN (bloquea), PATH (transitable; garantiza conectividad), WATER (bloquea), BRIDGE (transitable sobre agua). Es el único generador con semántica de **bloqueo**.

---

## 6. MapTools

- **No es un editor**: es un generador procedural por consola (`MapTools.main`, 20×20) + la entidad `MapEntity` con 4 capas: `logicMap` (bloqueo), `meshMap` (modelos de malla), `surfaceLayerTex` (texturas superpuestas, p. ej. carreteras) y `objects3DLayer` (adornos: árboles, casas) (`MT/MapEntity.java:16-19`).
- Expone estado de progreso para barra de carga (`ESTATE_0_7..7_7`, `MT/MapGenerator.java:15-22,96-100`).
- Capas de superficie y objetos: **sin implementar** (`:586-609`).
- No integrado: nadie importa `mapTools` salvo `MapTools.java`; módulo fuera del reactor Maven (`PerfectDayGame/pom.xml:65-69`).
- El editor de mapas previsto era externo: **Mappy** (inferido por `DiskLoader`, §4.7).
- Algoritmo útil para la reimplementación: ver §4.3 y recomendaciones §10.

---

## 7. Inventario de assets y estilo visual

### 7.1 Inventario (fuera de `target/`)

| Ruta | Píxeles | Bytes | Qué es / uso en código |
|---|---|---|---|
| `PerfectDay_Client/src/main/java/assets/sprites/soldier.png` | 98×34 | 2729 | Hoja de 3 frames (30×30, offsets x=2,34,66, y=2; `soldier.properties`) de un soldado chibi con casco dorado y lanza, vista frontal 3/4 superior, pixel-art estilo RPG Maker (inferido). Animación `active_wait`. Cargado por `DummyFactorySprites` (`.../dummyengine/commons/DummyFactorySprites.java:78-80`). |
| `.../sprites/lancer.png`, `archer.png`, `goliath.png`, `magican.png`, `assasain.png` | 98×34 | 2729 | **Idénticos byte a byte a `soldier.png`** (md5 `eea319a1…`). Placeholders. |
| `.../assets/dummy_icon/atacar_ico.png` | 20×20 | 477 | Icono espada (ataque). `DummyAttributeMiniPanel.java:129`. |
| `.../dummy_icon/def_ico.png` | 20×20 | 318 | Escudo (defensa). `:131`. |
| `.../dummy_icon/rest_ico.png` | 20×20 | 364 | Cruz blanca (resistencia/vida, inferido). `:133`. |
| `.../dummy_icon/dmg_ico.png` | 20×20 | 1211 | Estallido (daño). `:135`. |
| `.../dummy_icon/mov_ico.png` | 20×20 | 352 | Bota (movimiento). `:137`. |
| `.../dummy_icon/ini_ico.png` | 20×20 | 490 | Rayo (iniciativa). `:139`. |
| `.../dummy_icon/mover_ico.png` | 20×20 | 472 | Pergamino/libro (sin referencia encontrada). |
| `.../assets/dummy_assets/mainMenuBackground.png` | 1280×720 | 306945 | Ilustración vectorial plana: héroe chibi rubio con espada y escudo, castillo difuminado. Fondo de menú. |
| `.../dummy_assets/grass.png` | 1280×720 | 32168 | Fondo vectorial plano azul con colinas redondeadas en capas. Fondo del diálogo de combate (`DummyCombatDialog.java:40`). **No es textura de casilla** pese al nombre. |
| `.../dummy_assets/rock.png` | 1280×720 | 47029 | Fondo vectorial gris oscuro con estalactitas/estalagmitas (cueva). Sin referencia en Java. |
| `.../dummy_assets/text_background.png` | 638×192 | 9010 | Panel tipo pergamino amarillo claro con borde irregular. `DummyCombatTextArea.java:80`. |
| `.../assets/bg.jpeg` | 507×474 | 12787 | Render 3D low-poly: esfera roja con "orejas" y un lápiz/cono negro. Placeholder (sin referencia). |
| `.../assets/imgac.jpeg` | 40×31 | 637 | Miniatura de la esfera roja; icono "activación" (`ActivationStackPanel.java:34,48`). |
| `.../assets/imgcom.jpeg` | 40×37 | 797 | Miniatura de la esfera; icono "combate" (`ActivationStackPanel.java:35,51`). |
| `.../assets/imgTest.jpeg` | 420×300 | 16828 | Garabato a mano (monigote con flecha y "ART"). Prueba. |
| `PerfectDay_MinisDatabase/src/main/data/quest/{tutorial,defensa,primer_contacto}/icon_*.jpeg` | 64×64 | 1936 | **Idénticos** (md5 `08ca2f3f…`): miniatura de la esfera roja. Icono de misión (`SelectQuestPanel.java:203-208`). |

**Assets 3D**: ninguno. Referenciados pero ausentes: `textures/` (`grass.png`, `rock.png`, `rock0..11.png`, `cell.gif`/`celda.GIF`, `numbers.jpg`, `tris.jpg`, `stShadow.Png`, `<MiniType>.JPG`) y `models/` (`ground.3ds`, `mSignal.3DS`, `msignal.3DS`, `stShadow.3ds`, `Tris.md2`, `<MiniType>.md2`, `house1.3ds`, `rocket.3ds`, `molino.MD2`) (`E3DMain:34-39,125-126,149-164`; `IE/impl/GatewayEngine3DImpl.java:50-52,223-224,307-325`). `Tris.md2`/"ogro" es probablemente el modelo de ejemplo de Quake II usado en demos de jPCT (inferido).

### 7.2 Estilo visual

- **Juego real (2D)**: tablero cenital de casillas cuadradas de **30 px** con colores planos; minis dibujados como círculos de 24 px (`JBattelField.java:53-54,212-218`); sprites preparados pero placeholders.
- **Dirección artística emergente**: chibi/kawaii plano (menú) + pixel-art RPG (sprites/iconos) + fondos vectoriales planos de paleta suave (combate). **Incoherente** (tres estilos).
- **Motor 3D**: perspectiva 3/4 con cámara orbital libre, casilla = 1 unidad, sin assets.
- **Reutilizable**: `mainMenuBackground.png`, `grass.png`, `rock.png`, `text_background.png` (si la autoría es propia, inferido). **No reutilizable**: sprites e iconos (duplicados y con probable origen RPG Maker → riesgo de licencia, inferido), esferas/garabatos.

---

## 8. Dependencias

| Módulo | Declarado | Real / observaciones |
|---|---|---|
| `PerfectDayGame/pom.xml` (padre) | Java **1.6** (`:29-30`); `PerfectDay_Client:1.0`, `junit 3.8.1`, `smack 3.0.4`, `log4j 1.2.12`, `xstream 1.3` (`:36-64`); repos `http://maven.it.su.se/...` y `http://repository.codehaus.org` (`:11-21`) | Codehaus cerrado desde 2015; HTTP sin TLS (Maven ≥3.8.1 lo bloquea). Módulos del reactor: DashBoard, IEngine3D, MinisDatabase (`:65-69`): **IEngine y MapTools no están en el reactor**. |
| `PerfectDay_IEngine/pom.xml` | junit 3.8.1 | Usa `engine3D.*` y `com.threed.jpct.SimpleVector` sin dependencia declarada → no compila. Incluye `App.java` "Hello World" de arquetipo. |
| `PerfectDay_IEngine3D/pom.xml` | junit 3.8.1 | Necesita **jPCT 1.x** + **LWJGL 2.x** (+ nativos) no declarados ni presentes. `Main.java` en paquete por defecto. |
| `PerfectDay_MapTools/pom.xml` | junit 3.8.1 | Java puro, compila (inferido). |
| `MapGenerator/pom.xml` | Java 1.6, junit 3.8.1, `es.bitsonfire:PerfectDay_Client:1.0` (`:31-35`) | Proyecto independiente (sin padre); groupId `es.bitonfire` (sin "s") distinto de `es.bitsonfire` (typo). |
| Tests | `AppTest` de arquetipo (`assertTrue(true)`) en IEngine, IEngine3D, MapTools; `TestSectorMapGenerator` sin aserciones | Cobertura efectiva 0. |

Obsolescencia: Java 6, JUnit 3, log4j 1.2 (EOL, CVE-2019-17571 en SocketServer; inferido que no se usa), XStream 1.3 (múltiples CVE de deserialización), Smack 3.0.4, jPCT/LWJGL 2 (AWT canvas, sin soporte en macOS ARM moderno (inferido)).

Repositorio git: la raíz git es `/Users/miki/Desarrollo/GIT`; `PerfectDay/` aparece como no versionado y los ficheros originales como borrados (`git status`: ` D ../MapGenerator/...`, `?? PerfectDay/`). Se movieron sin `git mv` (inferido).

---

## 9. Problemas y deuda

Severidad: **A** = rompe funcionalidad, **M** = comportamiento incorrecto, **B** = calidad.

| ID | Sev. | Dónde | Problema |
|---|---|---|---|
| B-1 | A | `IE/impl/GatewayEngine3DImpl.java:257-262` | `generateHalmitonRoad` lanza `UnsupportedOperationException` → `movedMini` siempre falla. |
| B-2 | A | `IE/impl/GatewayEngine3DImpl.java:143-148` | Pasa el índice del bucle `i` como dirección en vez de `directions[i]`. |
| B-3 | A | `E3D/Engine3D.java:42-58` vs `E3D/Character3D.java:189` | Constantes **cruzadas**: `DIR_*` valen grados (0..315) y `DEG_*` valen índices 1..8, pero `setNewDestiny` exige 1..8. `E3DMain:186-197` usa `DIR_*` → el movimiento se ignora siempre. |
| B-4 | M | `IE/impl/GatewayEngine3DImpl.java:99` | Pasa `Engine3D.DEG_ESTE` (=3) como ángulo en grados → orientación 3°. |
| B-5 | A | `E3D/HandlEngine.java:353-383` | `insertNewSignal` ignora `posX,posY` y crea la señal invisible en el origen → `selectedMini`/`showtargets` no muestran nada. |
| B-6 | M | `IE/impl/GatewayEngine3DImpl.java:192,204` | Nombres de señal `"targets"+i` colisionan entre llamadas y `hidetargets` depende del mismo orden de lista. |
| B-7 | A | `IE/impl/GatewayEngine3DImpl.java:102-109` | El ejército 1 nunca se inserta (código comentado). |
| B-8 | M | `IE/impl/GatewayEngine3DImpl.java:30-37` | IDs de animación no casan con secuencias MD2 estándar (0 = todas las secuencias en jPCT, `E3D/AnimatedObject3D.java:32-33`; "muerte"=1 sería *stand*) (inferido). |
| B-9 | M | `E3D/HandlObj.java:137-147` | `getStaticModelFromMap` **elimina** el objeto del registro (usa `remove`); además `jointStaticShadow` busca `nameCharacterToJoint+"shd".toUpperCase()` (precedencia, `E3D/HandlEngine.java:336`). |
| B-10 | M | `E3D/HandlObj.java:87` | `maxYCamPos = -(maxX + maxYCamPos)` usa el propio campo (0) en vez de `maxZ`. |
| B-11 | M | `E3D/Engine3D.java:765-768,778` | `moveCamera` asigna `py` absoluto tras validar `posCamY+py`; `MAX_LOW_POSITION_CAMERA=1.25` positivo permite bajar la cámara por debajo del suelo (Y invertido) (inferido). |
| B-12 | A | `MG/SectorMapGenerator.java:271-283` | Sectores generados en columnas (`:107-121`) pero colocados en **diagonal** (`xp+=5; yp+=5`): solapes, huecos y `IndexOutOfBounds` silenciado (`MG/model/Sector.java:42-51`). |
| B-13 | A | `MG/SectorMapGenerator.java:100-101` | `getBattelfield()` devuelve `Field[][]` vacío (TODO). |
| B-14 | M | `MG/SectorMapGenerator.java:293-295,322-324` | Bucles `k/i<k/j<k` O(n³) que nunca procesan la última fila/columna ni la zona de offset más allá de `maxLen-1`. |
| B-15 | M | `MG/SectorMapGenerator.java:137`, `:226-232` | `paintAsciiMap` con tamaño fijo 15×17; `getNextSize` nunca devuelve 5 (MAX inalcanzable). |
| B-16 | M | `CL/generator/Terrain.java:21,67` | `COBBLED=0x9` no es bit propio: `isAnd(COBBLED)` es cierto para cualquier GRASS o MONTAIN → todo se etiqueta "C". |
| B-17 | M | `MG/model/*DistributionFun*.java`, `Sector.java:96,113` | `new Random(currentTimeMillis())` por llamada → sectores generados en el mismo ms son idénticos; matriz de distribución de tamaño fijo vs. sector variable; `RandomDistributionFuction` en bucle infinito si `max > x·y`. |
| B-18 | M | `CL/generator/simple/SimpleMapGenerator.java:30-33,47-53` | Probabilidad de herencia 0.001 (parece invertida) → ruido uniforme; tipo inicial aleatorio descartado (`:71`). |
| B-19 | A | `CL/generator/simple/SimpleMapGenerator.java:45-66` | Recursión DFS sin límite → `StackOverflowError` en mapas grandes (inferido). |
| B-20 | M | `CL/generator/simple/SimpleBattelFieldVerifier.java:52-56,78-93` | `j` no se reinicia por fila (solo se recorre la fila 0); límites `>0` en vez de `>=0`; verificador inoperante porque `isBlock()` = false (`CL/Field.java:158-161`). |
| B-21 | A | `MT/MapGenerator.java:453,488` | Si `|endY-startY| > sizeX` (mapas con `sizeY > sizeX`) → `pointsInSection=0`, `lastPoint=null` → NPE. |
| B-22 | M | `MT/MapGenerator.java:258-270` | "Rotación 90º" es en realidad reflexión por la antidiagonal. |
| B-23 | M | `MT/MapGenerator.java:337-346` | Sin verificación global de conectividad tras el río (inferido: puede cortar caminos). |
| B-24 | M | `E3D/Trooper.java:37-46,67-82,184-194` | Campo `numSoldiers` nunca asignado (sombra del parámetro) → `setAnimationSequence` no hace nada; inversión de offsets aplicada en cada iteración; nombres con sufijo 0,2,4 vs 0..n-1. |
| B-25 | M | `E3D/EngineLog.java:14,26,36-47` | `Calendar` estático capturado una vez → todas las entradas con la misma hora. |
| B-26 | M | `E3D/Engine3D.java:331-332,85` | Animación y movimiento por frame (sin delta-time) → velocidad depende de FPS. |
| B-27 | B | `E3D/AnimationStack.java:27,36,42,47`; `E3D/Engine3D.java:565,632` | `System.out` en cada operación y "ni entro" en cada frame ocupado. |
| B-28 | M | `E3D/DiskLoader.java:38-43` | `dirTex != null` siempre cierto; `list()` devuelve null si el directorio no existe → NPE. |
| B-29 | M | `E3D/HandlEngine.java:224` | Para `AnimatedObject3D` el ángulo `int` se pasa como radianes a `Object3D.rotateAxis` (solo `Character3D` lo convierte). |
| B-30 | B | `E3D/Engine3D.java:712` | Comentario "Activamos filtering" pero `FILTERING_DISABLED`. |
| B-31 | B | `E3DMain:131-145` | Código comentado que llama a API inexistente (`LoadMapArchive` 3 args, `printTranslateCode`, `generateNewTerrainMapTranslationList`). |
| B-32 | B | `IE/Field3D.java`, `IE/Mini3D.java`, `PerfectDay_IEngine/src/main/java/es/bitsonfire/App.java` | Clases vacías/huérfanas de arquetipo. |
| B-33 | M | `BattleFieldQuest.java:50,67` (fuera de alcance) | `new BattelField(y, x)` crea `[y][x]` pero se rellena `[i][j]` con `i<x` → solo funciona con mapas cuadrados. |
| B-34 | B | Varios | Concurrencia: hilo de render y hilo de juego comparten Hashtables/`Vector` y estado de cámara sin protocolo explícito; solo `World` se sincroniza (inferido: riesgo de carreras). |
| B-35 | B | Convenciones | Ejes inconsistentes: cliente N=+x/O=+y (`CL/BattelField.java:90-144`), motor N=+z/E=+x (`E3D/Character3D.java:193-243`). |

Código muerto: toda la pasarela 3D, `Trooper`, `TerrainTextureHelper` sin texturas, `SimpleMapGenerator` + verificador, `SectorMapGenerator`, `mapTools`, `DiskLoader.LoadMapArchive`, `HandlEngine.mergeTexturesLikeBlending` (`:464-478`, calcula y descarta), `Engine3D.ANIM_*` (`:60-65`), `ObjectManager` bloque comentado (`:187-267`).

---

## 10. Recomendaciones para la reimplementación

1. **Contrato vista↔lógica basado en eventos de dominio serializables**, no en llamadas a métodos con objetos de dominio. La lógica emite eventos (`MiniMoved{id, path[]}`, `AttackResolved{atacante, objetivo, tipo, resultado}`, `MiniDied`, `SupportApplied`, `MiniActivated{id, reachable[]}`, `TurnChanged`…) y la vista emite **intenciones** (`SelectCell{x,y}`, `ConfirmAction`, `EndTurn`). Sustituye tanto a `GatewayEngine3D` como a `GraphicsEngine` y habilita multijugador/IA/replays con el mismo canal.
2. **El camino lo calcula la lógica**, no la vista: el evento de movimiento lleva la ruta completa (la pasarela intentaba recalcularla con `generateHalmitonRoad`).
3. **Conservar el patrón "cola de animaciones"** con dos modos (bloqueante / concurrente) pero por actor y con *timelines* (o promesas) y **delta-time**; la vista notifica `AnimationsIdle` para que la lógica/IA sepa cuándo continuar.
4. **Un único modelo de terreno** con propiedades de juego explícitas en datos: `{id, coste_movimiento, transitable, bloquea_LdV, cobertura, altura?, tags}`. Partir de GRASS/TREE/ROCK (costes 1/1/3) y decidir si se recuperan bloqueo de LdV (ROCK, comentado) y los tipos de `Terrain`/MapTools (camino, agua, puente, casas). Separar **suelo** y **obstáculo** en capas (como el bitmask) en vez de bits mágicos.
5. **Generador procedural**: tomar como base el de **MapTools** (zonas de despliegue + caminos garantizados + río con puentes + núcleos de montaña) y añadir: semilla reproducible, verificación de conectividad por BFS/flood-fill entre zonas de despliegue, simetría opcional para equidad, y "decoradores" tipo SectorMapGenerator (casas precedidas de camino) como pasada posterior. Descartar `SimpleMapGenerator` y la colocación de sectores actual.
6. **Mapas como datos versionables** (JSON/TMX de Tiled) con varias capas (suelo, superficie, objetos) — continuidad con la idea de 3 capas Mappy/`MapEntity`. Usar **Tiled** como editor en lugar de un editor propio (inferido: suficiente para el alcance).
7. **Render**: decidir 2D cenital/isométrico vs 3D. Con los assets existentes (ninguno 3D, sprites placeholder) un **2D con tiles** es lo más barato; el auto-tiling por cuadrantes (§4.6) es directamente portable (o sustituible por *terrain sets* de Tiled / autotile de Godot).
8. **Sistema de coordenadas único** documentado (x→este, y→norte o convención de pantalla) y un único mapeo casilla↔mundo.
9. **Assets**: rehacer sprites e iconos (duplicados y con riesgo de licencia); evaluar reutilizar los fondos vectoriales 1280×720 y el pergamino si su autoría es propia.
10. **Pruebas**: generadores con semilla fija y aserciones de invariantes (tamaño, zonas libres, conectividad, proporciones) y *golden files* ASCII; los tests actuales no aseguran nada.

### Decisiones candidatas

| ID propuesto | Nivel | Decisión | Razón |
|---|---|---|---|
| DEC-C1 | alta | Contrato cliente↔lógica por **eventos/intenciones serializables**, sin objetos de dominio ni motor expuestos. | Los dos contratos existentes son incoherentes, acoplados a `Mini`/`Field`/`Game` y no sirven para red/IA (§2.2, §2.4). |
| DEC-C2 | alta | La **ruta de movimiento la calcula la lógica** y viaja en el evento. | La vista no debe conocer reglas de coste; el intento original quedó sin implementar (B-1). |
| DEC-C3 | media | Mantener **cola de animaciones por actor con modo bloqueante/concurrente y delta-time**, con evento de fin. | Patrón valioso del motor 3D; sus defectos (global, por frame, sin fin) son corregibles (§3.4, B-26). |
| DEC-C4 | alta | **No portar el motor jPCT ni sus módulos**; elegir motor moderno nuevo. | Librerías no declaradas/obsoletas, cero assets 3D, prototipo nunca integrado (§3.7, §8). |
| DEC-C5 | media | **Modelo de terreno data-driven** (coste, transitable, LdV, cobertura) con capas suelo/obstáculo. | Hoy hay 3 taxonomías incompatibles (TypeField, Terrain bitmask, códigos MapTools) y solo el coste tiene efecto (§5). |
| DEC-C6 | media | Generador procedural basado en **MapTools + verificación BFS + semilla**; descartar SimpleMapGenerator y SectorMapGenerator como base. | MapTools es el único que garantiza jugabilidad (§4.8); los otros no producen salida válida. |
| DEC-C7 | media | Formato de mapa **Tiled (TMX/JSON) multicapa** y editor externo. | Continúa la intención Mappy de 3 capas sin construir editor propio (§4.7, §6). |
| DEC-C8 | media | **Sistema de coordenadas único** documentado. | Ejes contradictorios entre cliente y motor (B-35). |
| DEC-C9 | media | **No reutilizar sprites/iconos actuales**; revisar licencia de cualquier asset heredado. | Duplicados placeholder y estilo probablemente RPG Maker (§7). |

---

## 11. Glosario de términos (original → significado)

| Término original | Significado |
|---|---|
| `BattelField` (sic) | Campo de batalla: matriz `Field[][]` del tablero. |
| `Field` / `Filed` (sic) | Casilla del tablero (x, y, z, tipo, ocupante, apoyos). `Filed` es una clase vacía errónea. |
| `TypeField` | Tipo de casilla efectivo en juego: GRASS, TREE, ROCK. |
| `Terrain` | Tipo de terreno como máscara de bits (suelo + obstáculo) del generador por sectores. |
| `TYPE_MASK` / `OBSTACULE_MASK` | Byte bajo (suelo) / byte alto (obstáculo) de `Terrain`. |
| `PriorityTerrain` | Par (terreno, probabilidad) para selección ponderada. |
| `Sector` | Submatriz 2-4 × 2-4 del mapa generado por sectores. |
| `DistributionFunction` | Patrón 0/1 que decide en qué celdas de un sector se coloca algo (aleatorio o en línea/L). |
| `fuzzyMap` ("alisar") | Ensamblado de sectores + relleno + reglas de vecindad (precedencia de obstáculos, conexión de caminos). |
| `terrainFiller` | Terreno de relleno de huecos y bordes. |
| `connectionTerrain` | Terreno que debe quedar conectado (p. ej. camino). |
| `PassCost` | Coste de movimiento por entrar en la casilla. |
| `isBlock` | Si la casilla bloquea línea de visión (desactivado). |
| `Mini` | Miniatura: unidad del jugador en el tablero. |
| `Engine3D` | Hilo de render jPCT. |
| `HandlEngine` | Fachada del motor 3D (handler). |
| `HandlObj` | Registro de objetos del mundo 3D por nombre. |
| `Toys` | Objetos del mundo (adornos, personajes) en jerga del motor. |
| `Signal` / señal | Marcador 3D sobre una casilla (selección, alcance, cursor). |
| `Character3D` | Personaje MD2 animado con movimiento por casillas. |
| `AnimationStack` | Cola (no pila) FIFO de órdenes de animación/movimiento. |
| `LittleAction` | Orden individual de la cola. |
| `MODE_*_NOT_WAIT` | Orden que no bloquea la cola. |
| `Trooper` | Escuadra de 1-6 soldados en formación. |
| `TerrainObject3D` | Malla única del terreno con tabla polígono→casilla. |
| `TerrainTextureHelper` | Auto-tiling de transiciones entre textura base y secundaria. |
| `Tile` (en celda) | Cuarto de casilla (4 por casilla) en el terreno 3D. |
| `textura base / secundaria` | Material 0 (p. ej. hierba) / material 1 (p. ej. roca) del terreno 3D. |
| `Mappy` | Editor de mapas por tiles externo cuyo formato carga `DiskLoader`. |
| `MapEntity` | Mapa de MapTools: capas lógica, malla, superficie, objetos. |
| `logicMap` / `meshMap` | Capa de bloqueo (0/1) / capa de modelos de malla. |
| `PATH` / `BRIDGE` | Camino garantizado entre bandos / puente sobre río. |
| Zona de despliegue (`PLAYER_START_POSITION`) | 2 filas libres en cada extremo del mapa. |
| `GatewayEngine3D` (pasarela) | Interfaz lógica→motor 3D. |
| `GraphicsEngine` | Interfaz lógica→motor 2D del cliente (la usada realmente). |
| `Support` / apoyo | Efecto que una mini proyecta sobre casillas cercanas. |
| `Quest` / misión | Escenario de un jugador con mapa `.properties`. |
| `generateHalmitonRoad` | Cálculo de ruta entre casillas (sin implementar). |
