---
id: ANA-010
type: doc
title: Gráficos y assets
status: vigente
tags: [analisis, graficos, motor-3d, jpct, assets, licencias]
relations:
  refines: [ANA-000]
  related: [ANA-D, ANA-B, REQ-060, REQ-070, DEC-002, DEC-009, DEC-010, DEC-011]
---

# Gráficos y assets

Este documento cubre el motor 3D jPCT, el contrato de vista `GatewayEngine3D`, la cola de animaciones y el inventario de assets. **El juego que se ejecutaba no usaba el motor 3D**: pintaba con la UI Swing 2D de [[ANA-009]]. Detalle en [[ANA-D]] §2-3 y §7.

## 1. Motor 3D (`PerfectDay_IEngine3D`)

- **Librería:** jPCT 1.x desktop (≈1.17–1.20, 2008-2010; inferido por la API) sobre LWJGL 2.x / OpenGL, embebido en un `Canvas` AWT. No es jMonkeyEngine ni Java3D.
- **No compila:** jPCT y LWJGL no están declarados en ningún `pom.xml` ni hay sus JAR en el árbol.
- **No hay ningún asset 3D en el repositorio.** Faltan los directorios `textures/` y `models/`: `ground.3ds`, `mSignal.3DS`, `stShadow.3ds`, `Tris.md2`, `<MiniType>.md2`, `rock0..11.png`, `cell.gif`, etc.
- **Qué renderiza:**
  - terreno de 2 materiales como una sola malla (4 *tiles* por casilla) con capa de rejilla;
  - personajes MD2 animados;
  - "señales" sobre las casillas;
  - sombras desactivables (ninguna, *blob* o *shadow map*);
  - HUD de depuración.
- **Resolución:** 640×480 a 35 FPS.
- **Cámara:** perspectiva 3/4 (*pitch* ≈ 54°, inferido) con desplazamiento, órbita y zoom con el ratón. El *picking* de la casilla bajo el ratón está implementado, pero nadie lo consume.
- **Coordenadas:** la casilla (x,y) se traduce al punto del mundo (x, −0.15, y) y la altura `z` se ignora. Los ejes no coinciden con los del cliente ([[ANA-003]] §1).
- **Completitud:** prototipo técnico de ≈40 % (inferido), con una demo (`Main`): un ogro MD2 sobre un terreno aleatorio de 12×12. **Nunca se integró ni se empaquetó.**

## 2. Contrato `GatewayEngine3D`

| Operación | Semántica |
|---|---|
| `init(army1, army2)` | Crea el terreno a partir del `BattelField` e inserta un personaje por unidad (el ejército 1 está comentado: nunca se inserta) |
| `movedMini(unidad, casillaIni, casillaFin)` | Animación de correr + pasos por dirección + vuelta a reposo. **Siempre falla**, porque `generateHalmitonRoad` lanza `UnsupportedOperationException` |
| `atack(unidad, primario)`, `action`, `death`, `support` | Encolan animaciones bloqueantes |
| `activated` / `deactivated(unidad, casilla, alcanzables)` | Marca la unidad seleccionada y las casillas alcanzables |
| `showtargets` / `hidetargets`, `selectedMini` / `deselectedMini` | Señales en las casillas (rotas: se crean invisibles en el origen) |
| `getEngine3D()` | Fuga de abstracción: devuelve el motor concreto |

- **Dirección única lógica → vista:** el motor nunca llama a la lógica. Es correcto como idea, pero no hay ningún canal de entrada (clic en casilla → intención).
- **Acoplamientos:** importa el singleton `Game` y los tipos de dominio `Mini` y `Field`. La identidad visual es `""+mini.getId()`.
- **Ausencias:** notificación de fin de animación, HUD, cámara y carga y descarga de la batalla.

## 3. Cola de animaciones: el concepto que se conserva

`AnimationStack` es una cola FIFO global de órdenes (`LittleAction`) que el hilo de render consume a una por frame:
- **Animar:** fija una secuencia MD2 en uno de 4 modos:
  - `MODE_NOT_LOOP`: una vez, bloqueante;
  - `MODE_NOT_LOOP_NOT_WAIT`: una vez, no bloqueante;
  - `MODE_LOOP`: bloquea durante un ciclo;
  - `MODE_LOOP_NOT_WAIT`: en bucle, no bloqueante.
- **Mover:** dirección 1..8, con velocidad de giro y de avance.

```
por frame:
  si no hay un personaje ocupado (con animación primaria en curso o moviéndose):
      a = cola.primero()
      si a es ANIMAR: fijar la secuencia (los modos *_NOT_WAIT no marcan "primaria")
      si a es MOVER:  setNewDestiny(dirección, giro, velocidad)
      ocupado = personaje(a) ; cola.quitarPrimero()
```

- **Valioso:** la lógica no espera a la animación, y una cola de efectos con un modo bloqueante y otro concurrente sirve para reproducir los eventos de dominio en orden.
- **Defectos:**
  - es una sola cola global, así que nunca hay dos unidades animándose a la vez salvo con los modos `*_NOT_WAIT`;
  - la velocidad depende del *frame rate* (sin *delta-time*; unos 1,1 s por casilla a 35 FPS, inferido);
  - las constantes de dirección y de grados están cruzadas, de modo que el movimiento se ignora;
  - no hay evento de fin.

Dirección: un **contrato de vista basado en eventos de dominio serializables**:
1. La lógica emite `UnidadMovida{id, ruta[]}`, `AtaqueResuelto`, `UnidadMuerta`, etc.
2. La vista los traduce a *timelines* por actor, con *delta-time*.
3. La vista notifica `AnimacionesTerminadas` y emite intenciones (`SeleccionarCasilla`, `Confirmar`, `FinTurno`).

**La ruta la calcula la lógica**, no la vista ([[DEC-009]]). El auto-tiling por cuadrantes es portable ([[ANA-003]] §6).

## 4. Inventario de assets

| Asset | Tamaño | Qué es | ¿Reutilizable? |
|---|---|---|---|
| `sprites/{soldier,lancer,archer,goliath,magican,assasain}.png` | 98×34, 3 *frames* de 30×30 | **6 copias idénticas** byte a byte de un soldado *chibi* en pixel-art estilo RPG Maker (inferido); animación `active_wait`. No se usan en partida | **No**: *placeholder* con riesgo de licencia |
| `dummy_icon/*.png` (7) | 20×20 | Iconos de espada, escudo, cruz, estallido, bota, rayo y pergamino (ficha de unidad) | **No**: probable origen RPG Maker (inferido) |
| `dummy_assets/mainMenuBackground.png` | 1280×720 | Ilustración vectorial plana: héroe *chibi* y castillo (fondo de menú) | Sí, si la autoría es propia (inferido) |
| `dummy_assets/grass.png`, `rock.png` | 1280×720 | Fondos vectoriales: colinas azules y cueva. **No son texturas de casilla** | Sí, si la autoría es propia |
| `dummy_assets/text_background.png` | 638×192 | Panel tipo pergamino | Sí, si la autoría es propia |
| `bg.jpeg`, `imgac.jpeg`, `imgcom.jpeg`, `icon_*.jpeg` de las misiones | varios | Esfera roja *low-poly* (*placeholder*); los 3 iconos de misión son idénticos | No |
| `imgTest.jpeg` | 420×300 | Garabato de prueba | No |
| Assets 3D | — | **Ninguno** | — |

**Estilo visual:** incoherente. Mezcla *chibi*/*kawaii* plano en el menú, pixel-art RPG en los *sprites* e iconos y fondos vectoriales suaves en el combate. El tablero real es cenital, con colores planos.

## 5. Riesgo de licencia

- Los *sprites* e iconos parecen de estilo RPG Maker (inferido). Si proceden de sus RTP, su licencia solo permite usarlos con ese motor. **No se reutilizan.**
- `Tris.md2`, el "ogro" de la demo, es probablemente el modelo de ejemplo de Quake II usado en las demos de jPCT (inferido). Tampoco está en el repositorio.
- Los fondos vectoriales y el pergamino solo pueden reutilizarse si se confirma que la autoría es propia.

Hay que revisar la licencia de todo asset heredado antes de publicarlo.

## 6. Conclusión

- No se porta jPCT ni sus módulos ([[DEC-011]]).
- La nueva versión es web sin instalación ([[REQ-070]]), con la pila de [[DEC-002]].
- Tablero con resaltados ([[REQ-060]]). Como no hay assets 3D, [[ANA-D]] recomienda un 2D con tiles por ser lo más barato.
- Mapas Tiled ([[DEC-010]]).
- Assets nuevos, salvo los fondos de autoría propia confirmada.
