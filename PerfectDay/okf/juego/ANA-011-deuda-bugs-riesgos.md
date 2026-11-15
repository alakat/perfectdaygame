---
id: ANA-011
type: doc
title: Deuda, bugs y riesgos
status: vigente
tags: [analisis, bugs, deuda-tecnica, seguridad, dependencias, riesgos]
relations:
  refines: [ANA-000]
  related: [DEC-018, ANA-A, ANA-B, ANA-C, ANA-D, REQ-013, REQ-022, REQ-025, REQ-030, REQ-032, REQ-033, REQ-036, REQ-038, REQ-042, REQ-071, REQ-072, REQ-073, DEC-002, DEC-004, DEC-007, DEC-011]
---

# Deuda, bugs y riesgos

Tabla consolidada de los defectos más graves de los cuatro informes, con su impacto en la reimplementación. Para cada uno se indica el ID original del informe fuente: `A-B1` = [[ANA-A]] §6 B1, `B-9.2.1` = [[ANA-B]] §9.2 punto 1, `C-B3` = [[ANA-C]] §10.2 B3, `D-B-12` = [[ANA-D]] §9 B-12.

**Severidad:**
- **crítica:** impide una partida coherente, permite trampas o permite ejecución remota de código;
- **alta:** altera las reglas o rompe una funcionalidad visible;
- **media:** comportamiento incorrecto acotado;
- **baja:** calidad.

**Impacto en la reimplementación:**
- **corregir:** la regla o funcionalidad se porta y la nueva versión debe evitar el defecto, con un test que lo cubra ([[DEC-007]], [[REQ-072]]);
- **no aplica:** el subsistema no se porta ([[DEC-011]]), aunque se conserve la lección;
- **decidir:** podría ser intencional y requiere una decisión de diseño.

## 1. Bugs consolidados

### 1.1 Reglas y contenido

| ID | Subsistema | Descripción | Severidad | Impacto | Origen |
|---|---|---|---|---|---|
| BUG-001 | Tiempo | `ut = game.getActualTime(); ut.plus(...)` muta el reloj global, que se adelanta (veneno, ataques preparados, hechizos) | crítica | corregir | A-B1, B-9.2.3 |
| BUG-002 | Estados alterados | `timeEffect.plus(t)` muta la duración del estado; en `PoisonedState` son constantes `static final` que crecen sin límite | alta | corregir | A-B2 |
| BUG-003 | Estados alterados | Una sola instancia de `State` por arma, compartida entre víctimas: el veneno solo daña a la última y `clearState` borra los sucesos de todas | alta | corregir | A-B3 |
| BUG-004 | Atributos | `noZeroLess` no tiene efecto: los atributos pueden quedar negativos | media | corregir | A-B4 |
| BUG-005 | Alcances | Lanza: `\|dx\|≤2 OR \|dy\|≤2`, que alcanza franjas de todo el mapa en vez de la cruz de radio 2 | alta | corregir | A-B5 |
| BUG-006 | Apoyos | Los modificadores hacen `set(get()+n)` sobre una unidad con estados alterados: el estado queda "horneado" en el valor base | alta | corregir | A-B6 |
| BUG-007 | Combate multiobjetivo | La pila de apoyos no se limpia entre objetivos (se aplican N veces) y el estado del arma se pierde | media | corregir | A-B7 |
| BUG-008 | Hechizos | Los PM nunca se descuentan | alta | corregir | A-B8 |
| BUG-009 | Hechizos | Área centrada en el lanzador; NPE con `affected_area=NONE`; argumentos de alcance invertidos | media | corregir | A-B9, A-B10 |
| BUG-010 | Hechizos | `CastSpellsProcessor` lanza `UnsupportedOperationException` y mata el bucle de eventos: los hechizos no funcionan | crítica | corregir | A-C5, B-9.1.3 |
| BUG-011 | Muerte | Las muertes por veneno no se recogen hasta el siguiente combate | media | corregir | A-B11 |
| BUG-012 | Ataques preparados | El alcance se valida desde la casilla **original** del atacante aunque se haya movido | media | corregir ([[DEC-018]]) | A-B12 |
| BUG-013 | Apoyos | Los apoyos de las unidades muertas siguen registrados en las casillas | baja | corregir | A §3.5 |
| BUG-014 | Contenido | Curandero: `ClassCastException` (`setCaster` sobre la acción equivocada) y no indexado | alta | corregir | A-C1, B §9.3 |
| BUG-015 | Contenido | Cañón: área sin asignar (NPE) y función de impacto incompatible: no carga | alta | corregir | A-C2 |
| BUG-016 | Contenido | Dos rutas de creación de unidades con valores distintos (Axe 4/8 UT frente a 1/10 UT, paralizado −3/20 frente a −2/30, atributos base) | alta | corregir | A §6.3 |
| BUG-017 | Contenido | Referencias por nombre sin validar al cargar: NPE o `System.exit(0)` ante datos erróneos | alta | corregir | A §5.7, B §4.2 |
| BUG-018 | Contenido | `SupportFactory` compara `orden` con `"active"`: los apoyos activos son inalcanzables | media | no aplica | A-C6 |
| BUG-019 | Progresión | La tabla de MAGICAN suma 0.95; ASSASAIN reutiliza la de SOLDIER; el Druida (sanador) es de clase SOLDIER | media | corregir ([[DEC-018]]) | A §3.9, §6.3 |
| BUG-020 | «¡A por ellos!» | El límite de 3 intentos no se aplica (`count` sin uso); la tirada es local y no se valida | media | corregir | B §3.3; resuelto en [[ANA-002]] |
| BUG-021 | Combate | Escala de daño en `double`, mostrada ×100 en la UI; `critical` nunca se informa | baja | corregir ([[DEC-018]]) | A §3.4 |
| BUG-022 | IA | Mueve mutando el tablero sin evento ni reproyección de apoyos; cuenta `doNothing` dos veces (inferido) | media | corregir | B §6 |

### 1.2 Mapas y gráficos

| ID | Subsistema | Descripción | Severidad | Impacto | Origen |
|---|---|---|---|---|---|
| BUG-023 | Mapas de misión | `BattelField(y, x)` con índices `[i<x][j<y]`: solo funcionan los mapas cuadrados | media | corregir | A-C7, C-B7, D-B-33 |
| BUG-024 | Generadores | `SimpleMapGenerator`: probabilidad de herencia invertida (ruido) y recursión DFS con riesgo de *stack overflow* | media | no aplica | A-C8, D-B-18, D-B-19 |
| BUG-025 | Generadores | `SectorMapGenerator`: colocación en diagonal y `getBattelfield()` vacío | media | no aplica | D-B-12, D-B-13 |
| BUG-026 | Generadores | MapTools: NPE si `sizeY > sizeX`; sin verificación de conectividad tras el río | media | corregir | D-B-21, D-B-23 |
| BUG-027 | Coordenadas | Ejes contradictorios: el cliente usa N=+x y O=+y; el motor 3D, N=+z | media | corregir | D-B-35 |
| BUG-028 | Motor 3D | `generateHalmitonRoad` sin implementar, señales invisibles, constantes de dirección cruzadas y ejército 1 sin insertar | alta | no aplica | D-B-1..7 |
| BUG-029 | Animación | Velocidad dependiente de los FPS; cola global sin evento de fin | media | corregir | D-B-26 |

### 1.3 Motor de ejecución, red y preparación de partida

| ID | Subsistema | Descripción | Severidad | Impacto | Origen |
|---|---|---|---|---|---|
| BUG-030 | Hilos | Un hilo por comando: los mensajes de red se reordenan y se escribe en una `ArrayList` no sincronizada | crítica | no aplica | B-9.1.1 |
| BUG-031 | Hilos | *Lost wake-up* en `EventManagerRunnable`; sin `try/catch`: cualquier excepción congela la partida | alta | no aplica | B-9.1.2, B-9.1.3 |
| BUG-032 | Hilos | `ThreadGroup` como *service locator*, con descarte silencioso de eventos | alta | no aplica | B-9.1.6, C-B15 |
| BUG-033 | Hilos y UI | Diálogos modales y `wait(1500)` dentro del hilo de eventos bloquean la partida | media | corregir | B-9.1.8 |
| BUG-034 | Red | Pop ciego de la pila de activación en el cliente, sin desempate total: desincronización | crítica | corregir | B-9.2.1 |
| BUG-035 | Red | El host aplica sin validar el movimiento, el `ut` del turno y la propiedad de la unidad del cliente | crítica | corregir | B-9.2.6 |
| BUG-036 | Red | `utMoved` nulo en los movimientos del cliente: cuestan 0 UT | alta | corregir | B-9.2.2 |
| BUG-037 | Red | Estados, apoyos y sucesos de hechizo no se replican | alta | corregir | B-9.2.4 |
| BUG-038 | Red | El fin de partida no se comunica (`EndBattleEvent` nunca se instancia); `nextAccident` sigue tras el cierre | alta | corregir | B-9.2.5 |
| BUG-039 | Red | Sin *heartbeat*, timeouts, reconexión ni gestión de abandono | alta | corregir | B §5.5, C §6.3.6 |
| BUG-040 | Red | `MasterReferenceObject`: 10 000 ID pregenerados sin control de límite | media | no aplica | B §9.3 |
| BUG-041 | Ejército | El presupuesto se evita cerrando el diálogo; se admite un ejército vacío | alta | corregir | C-B1 |
| BUG-042 | Ejército | El host no revalida el ejército del rival, que llega con `cost=0` | crítica | corregir | C-B2 |
| BUG-043 | Preparación de partida | Un `DENY` no tratado deja al host bloqueado; `inGameConstruction` solo se limpia en caso de éxito | alta | corregir | C-B3 |
| BUG-044 | Preparación de partida | `case GAME_GO` sin `break` | baja | no aplica | C-B4 |
| BUG-045 | Misiones | Cancelar la selección de misión provoca una NPE | media | corregir | C-B5 |
| BUG-046 | Despliegue | Despliegue automático con *off-by-one* y filas negativas | media | no aplica | C-B8 |
| BUG-047 | Misiones | Las 3 misiones son idénticas, con títulos cruzados; `tooltip`/`tooltips`; `points` y `mission` se ignoran | baja | no aplica | C-B6, C-B12 |
| BUG-048 | Lobby | NPE si falla el login; NPE o `StringIndexOutOfBounds` con remitentes fuera del roster | media | no aplica | C-B9, C-B10 |
| BUG-049 | Enciclopedia | Serialización Java frágil, dos `helper.db` divergentes; la edición no persiste | media | no aplica | C-B14 |
| BUG-050 | Guardado | `GameBackUp` sin terminar (no `Serializable`, sin registro de eventos) | baja | no aplica | B §5.6 |
| BUG-051 | Seguridad | XStream 1.3 deserializa XML de la red: **ejecución remota de código** | crítica | no aplica | B §5.5, C §6.3.2 |
| BUG-052 | Seguridad | Contraseña de Gmail por línea de comandos y en el script de arranque | alta | no aplica | C §10.4 |
| BUG-053 | Build | Repositorios muertos, Java 1.6, módulos fuera del reactor, `windows-1256`, rutas absolutas | alta | no aplica | C §2.2, B §8 |
| BUG-054 | Web | La web GAE no arranca (imports inexistentes, `<from>`) | baja | no aplica | C-B17 |

Resumen: **54 defectos**. 33 son "corregir" y deben convertirse en casos de test de regresión de la nueva versión ([[REQ-072]]), 3 eran "decidir" (BUG-012, BUG-019 y BUG-021) y Miki decidió corregirlos el 2026-11-07 ([[DEC-018]]) y 18 son "no aplica".

## 2. Dependencias obsoletas

| Dependencia | Versión | Estado en 2026 | Riesgo |
|---|---|---|---|
| Smack | 3.0.4 (2007) | API reescrita en 4.x; repositorio `maven.it.su.se` caído | Alto |
| Servicio Google Talk XMPP | — | **Cerrado** a clientes de terceros | Bloqueante |
| XStream | 1.3 (2008) | Decenas de CVE de deserialización (p. ej. CVE-2013-7285 y la serie CVE-2021-39139..39154) | **Crítico** |
| log4j | 1.2.12 | EOL desde 2015; CVE-2019-17571, CVE-2021-4104 | Medio (no usa SocketServer ni JMSAppender, inferido) |
| JUnit | 3.8.1 | Obsoleta; cobertura efectiva 0 (tests sin aserciones) | Bajo |
| jPCT 1.x + LWJGL 2.x | sin declarar | Sin soporte en macOS ARM (inferido); AWT Canvas | No aplica |
| Java | source/target 1.6 | Los JDK modernos ya no compilan `-target 1.6`; `Thread.stop()` falla en JDK 20+ | Alto |
| Repositorios Maven | Codehaus y `maven.it.su.se` por `http` | Codehaus cerrado; Maven ≥3.8.1 bloquea HTTP | Build no reproducible |
| GAE Python 2.5 + Django 0.96 + `db` | API 1 | Runtime retirado | No aplica |
| NetBeans GUI Builder | `.form` | Acopla la UI al IDE | No aplica |

Ninguna se reutiliza. La nueva pila se fija en [[DEC-002]] y el build reproducible en [[REQ-073]].

## 3. Seguridad

1. **Ejecución remota de código por XStream (BUG-051).**
   - `MasterCommunication.receiveMessage`, `GameBuilderCommunicator`, `WarRoom` y `MessageChatListener` deserializan con XStream 1.3, sin lista blanca, XML recibido de otro usuario que incluye el nombre de la clase.
   - Cualquier contacto del roster podía ejecutar código en la máquina del jugador mediante cadenas de *gadgets* conocidas.
   - Lección para [[REQ-071]] y [[DEC-004]]: **prohibido deserializar grafos de objetos o clases arbitrarias** recibidos por la red. Solo se admiten mensajes validados contra un esquema.
2. **Confianza en el cliente** (BUG-035, BUG-036, BUG-042 y la tirada de «¡A por ellos!»): trampas triviales. Lección: servidor autoritativo que valida toda intención ([[REQ-030]], [[REQ-033]]).
3. **Credenciales de terceros** (BUG-052): contraseña de Gmail en claro en los argumentos y en el script. Lección: cuentas propias u OAuth ([[REQ-038]]).
4. **Superficie de denegación de servicio:** cualquier contacto podía abrir un diálogo modal remoto o dejar al host bloqueado con un `DENY` (BUG-043). Lección: limitación de peticiones y timeouts en la preparación de partida ([[REQ-032]]).
5. **Datos locales:** la serialización Java de `helper.db` supone un riesgo bajo (fichero local), pero es frágil.
6. **Licencias de los assets** (riesgo legal, no técnico): ver [[ANA-010]] §5.

## 4. Riesgos para la reimplementación

| Riesgo | Mitigación |
|---|---|
| Replicar sin querer un bug que el autor considera diseño (BUG-012, BUG-019, BUG-021) | Resuelto: [[DEC-007]] y [[DEC-018]] (se corrigen todos) |
| Escala de daño muy letal con VIT 1–4 | Reequilibrar con tests de simulación y la semilla fija ([[REQ-013]]) |
| Contenido original escaso (7 unidades, misiones *placeholder*) | El editor de unidades y las misiones en datos son el núcleo del valor ([[REQ-022]], [[REQ-042]]) |
| Pérdida de semántica al migrar los `.properties` | Migración automatizada con tests de equivalencia frente a [[ANA-006]] ([[REQ-025]]) |
