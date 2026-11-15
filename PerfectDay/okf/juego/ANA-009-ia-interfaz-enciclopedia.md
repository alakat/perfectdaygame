---
id: ANA-009
type: doc
title: IA, interfaz y enciclopedia
status: vigente
tags: [analisis, ia, ui, ux, enciclopedia]
relations:
  refines: [ANA-000]
  related: [ANA-B, ANA-C, REQ-026, REQ-040, REQ-041, REQ-060, REQ-061, REQ-062, REQ-063, REQ-064, DEC-009, DEC-011]
---

# IA, interfaz y enciclopedia

Este documento cubre el jugador automático, la interfaz Swing de partida con los conceptos de UX que merece la pena conservar, y la ayuda contextual del juego. Detalle en [[ANA-B]] §6-7 y en [[ANA-C]] §8.

## 1. IA (`Brain`)

### 1.1 Diseño

Usa un patrón estrategia configurable por `assets/brains/brain.properties`:
- `Brain.getTrun(mini, ut)` devuelve un `Turn {acciones, sucesos, ut}`.
- `AbstractBrain` instancia por reflexión tres subcerebros:
  - **GameBrain:** la estrategia global; elige las funciones de valoración.
  - **MotionBrain:** `getBestField(unidad)`, con la valoración `MovedFunction.getCualityOfField`.
  - **ActionBrain:** `getBestAction(unidad)`, con la valoración `SelectedActionFunction.getCualityOfAction`.

### 1.2 Implementación `simple`

```
turno_IA(unidad):
    si hay un enemigo al alcance del arma primaria: no moverse
    si no: ir a la casilla alcanzable con menor distancia al enemigo más cercano
           (MUTA el tablero directamente: sin MovedMiniEvent, sin reproyectar apoyos, sin replicar)
    si hay enemigos al alcance: atacar con el arma PRIMARIA al de menor vida restante
    coste = doNothing + (movimiento | doNothing) + doCombat + preparación   # doNothing contado dos veces (inferido)
    esperar 1,5 s dentro del hilo de eventos "para que lo vea el usuario"
```

Limitaciones:
- Ignora el arma secundaria, el contraataque, los apoyos, «¡A por ellos!» y los hechizos. Si la primaria no es un arma, como el `spell.cura` del Druida, nunca ataca.
- Se ejecuta dentro del bucle de eventos y lo bloquea.
- En modo escaramuza recibe 3 soldados fijos (`TODO : HAcer algo más molón`).

Dirección:
- la IA es un cliente más que envía intenciones al servidor ([[REQ-040]]);
- usa una heurística por puntuación de acciones (*utility AI*) sobre el núcleo de reglas, que se puede clonar ([[REQ-041]], [[DEC-009]]);
- se conserva la separación Game/Motion/Action como interfaz.

## 2. Interfaz Swing de partida

Ventana `DummyGraphicsEngine`, titulada "PerfectDay Suite de pruebas" (JFrame no redimensionable):

| Elemento | Descripción | Concepto que se conserva |
|---|---|---|
| Tablero (`JBattelField`) | Casillas de 30 px de color plano (hierba verde, roca gris, árbol verde claro). Unidades como círculos con una primitiva por clase de unidad (arco, lanza, escudo, sello, cuchillas), tono según el rango y bandera del color del jugador | Tablero con resaltados ([[REQ-060]]) |
| Panel de la pila de activación | 5 próximos sucesos con icono (activación o combate), nombre de 6 caracteres, rango y clase, y UT. El *hover* resalta la unidad | Pila de activación visible ([[REQ-061]]) |
| Barra de coste en UT | Bloques con lo gastado, lo pendiente de la acción elegida y el máximo del turno (`doNothing + mover + combate`) | [[REQ-062]] |
| Ficha de la unidad (`JMiniInfo`) | Iconos de ATQ, DEF, RES, daño, MOV e INI, más acciones y apoyo | Ficha de unidad ([[REQ-063]]) |
| Informe de combate | Diálogo **modal** con las líneas de `Command.info()`; hay que pulsar "Aceptar" | Registro de combate **no bloqueante** ([[REQ-064]]) |
| Menús | "About" ("pre Alfa 0.8.8") y "Debug > Show ActivationStack" (Alt+S) | — |

Controles y flujo de una activación:
1. El sistema activa una unidad: se marca en naranja, se rellena su ficha y los botones toman los nombres de sus armas.
2. **Mover:** resalta en rojo las casillas alcanzables; un clic mueve la unidad. Después se puede atacar.
3. **ataque_primario / ataque_secundario:** muestra con triángulos el alcance del arma; un clic sobre una unidad ataca y **cierra el turno**. No hay confirmación y no se impide atacar a un aliado (inferido).
4. **¡A por ellos!:** tirada que da casillas extra o, si falla, cierra el turno con penalización ([[ANA-002]]).
5. **Esperar** o la barra espaciadora: fin de turno con coste `doNothing`.
6. *Hover* sobre una unidad: muestra su ficha y el arco rosa de su apoyo.
7. Fin de partida: `JOptionPane` "El jugador que gano es: X" y se cierra la ventana (solo en el host).

Defectos de hilos:
- el JFrame se construye fuera del EDT;
- los modales y el `wait(1500)` de la IA bloquean el bucle de partida;
- el estado se lee sin sincronización.

Componentes sin uso o a medio hacer: `CreateBandDialog`, `DummyCombatDialog` (en desarrollo en la rama `feature/Dummy_Combat_Dialog`), `DummyCombatTextArea` (con *lorem ipsum*) y `DummySpriteTestPanel`. Dos contratos de vista conviven sin coherencia: `GraphicsEngine` (2D, basado en comandos y repintado) y `GatewayEngine3D` (basado en animaciones) ([[ANA-010]]).

**Conceptos de UX que se conservan:**
- la pila de activación visible con *hover* que resalta la unidad;
- la barra de coste en UT con previsualización de la acción elegida;
- el alcance de la acción y la zona de influencia del apoyo visibles al pasar el ratón;
- las casillas alcanzables resaltadas al elegir "Mover";
- la ficha de unidad con iconos por atributo.

Se sustituyen los diálogos modales por un registro de combate no bloqueante, y se añaden la confirmación de acciones y la prevención del fuego amigo (por decidir).

## 3. Enciclopedia

### 3.1 Modelo

- Jerarquía `DataBase → Location → Context → ActionHelpInformation{title, resumen, completText, next, preview, interesting[]}`.
- Se persiste con **serialización Java** en `helper.db`. Solo `DataBase` declara `serialVersionUID`, así que cualquier cambio de clase invalida el fichero.
- Se consulta por coordenadas numéricas `(location, context, action)`; si no existen, lanza `IndexOutOfBoundsException`.
- Tiene un editor propio (`HelperManagerGui`), con estos defectos:
  - ruta de Windows cableada;
  - las ediciones y los borrados no se guardan;
  - los "interesantes" se duplican.

### 3.2 Usos

- Diálogo "Enciclopedia" desde el menú Ayuda (tecla `I`): árbol, texto y enlaces Anterior / Siguiente / Interesante.
- Ctrl+I en el chat: muestra la ficha (0,0,0), la del Soldado, que es un *placeholder*. Probablemente nunca se dispara (inferido).
- *Splash* de inicio con el relato y los créditos: **comentado**.

### 3.3 Contenido de `helper.db`

```
Unidades
  Unidades: Soldado, Lancero, Goliath, Arquero, Mago   (fichas con atributos en estrellas, ataques, apoyo y coste)
  Características: (vacío)
  Ataques y acciones: Corte Rápido ("Ataque con la espada")
  Hechizos y sortilegios: (vacío)
  Estados: (vacío)
Inicio
  Splash Page: Ambientación (relato de 1630 caracteres firmado "Almuric": puente del camino del Este,
               "Los leones de Osgrom", mercenarios de Kesh), Creadores
```

- Los nombres de los apoyos en las fichas son "Tormenta de Espadas", "Muro de escudos" y "Fuego mágico".
- Hay **dos copias divergentes** de `helper.db`: la del módulo Help y la del DashBoard.
- Es la **única documentación de diseño en lenguaje natural** del proyecto: sirve de semilla del lore y de las fichas.

Dirección ([[REQ-026]]):
- contenido en texto versionado (Markdown o JSON);
- **ficha autogenerada desde el catálogo de contenido** para cualquier unidad, incluidas las creadas por usuarios;
- migrar el texto y el lore de `helper.db`.

El editor Swing y la serialización Java no se portan ([[DEC-011]]).
