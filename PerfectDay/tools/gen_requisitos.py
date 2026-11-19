#!/usr/bin/env python3
"""Genera okf/requisitos/REQ-*.md e INDEX.md desde una definición única (fuente de verdad).
Uso: python3 tools/gen_requisitos.py  (desde la raíz del proyecto)
Formato: plantilla oficial REQ + frontmatter del estándar del proyecto.
"""
import json, os, re, textwrap

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "okf", "requisitos")

AREAS = {
    "reglas": "Núcleo de reglas",
    "contenido": "Contenido y creación de unidades",
    "multijugador": "Multijugador",
    "unjugador": "Un jugador e IA",
    "mapas": "Campo de batalla y mapas",
    "interfaz": "Interfaz de partida",
    "nfr": "No funcionales",
}

# (id, slug, area, prioridad MoSCoW, iteración, título, descripción, criterios, dependencias, related, origen)
R = [
# ---------------- Núcleo de reglas ----------------
("REQ-001","linea-de-tiempo","reglas","must","1","Línea de tiempo y pila de activación",
 "El núcleo de reglas ordena la partida con una pila de activación de sucesos ordenados por UT (activaciones de unidad, ataques preparados, ticks y fin de estados, hechizos pendientes), sin rondas fijas.",
 ["Los sucesos se procesan en orden ascendente de UT con desempate total y estable (UT, secuencia de inserción).",
  "Cada suceso tiene un identificador estable; el servidor anuncia qué suceso se procesa y ningún cliente hace extracciones a ciegas.",
  "Al morir una unidad se eliminan de la pila todas sus activaciones y ataques preparados.",
  "Con la misma semilla y las mismas intenciones, dos ejecuciones producen el mismo orden de sucesos (test de determinismo)."],
 [], ["ANA-002","DEC-006"], "Funcionaba (ActivationStack). Bugs: reloj global mutable que se adelanta; pops ciegos en el cliente multijugador."),
("REQ-002","coste-ut-iniciativa","reglas","must","1","Coste en UT e iniciativa",
 "Cada acción consume UT y la siguiente activación de la unidad se programa en tiempo actual + coste del turno. La iniciativa abarata el coste según la fórmula original; los costes base son datos.",
 ["Costes base configurables por datos; por defecto mover 10, combatir 12, esperar 5, conjurar 8.",
  "coste(base, INI) = trunc(base/2 + max(0, base/2 − (INI<2 ? 0 : floor(INI)))): mover con INI 1 = 10, INI 3 = 7, INI ≥ 5 = 5.",
  "La UT es un valor inmutable: ninguna operación modifica el tiempo actual compartido.",
  "El coste total del turno lo calcula el servidor; el valor declarado por un cliente se ignora."],
 ["REQ-001"], ["ANA-002","DEC-006"], "Funcionaba; el servidor confiaba en el coste enviado por el cliente."),
("REQ-003","movimiento","reglas","must","1","Movimiento",
 "Una unidad activa puede moverse por la rejilla con conectividad 4-vecinos a cualquier casilla cuyo coste acumulado de terreno no supere su MOV; las casillas ocupadas no se atraviesan.",
 ["El conjunto de casillas alcanzables y la ruta los calcula el núcleo de reglas; la ruta viaja en el evento UnidadMovida.",
  "Coste de paso por terreno definido en datos (por defecto hierba 1, árbol 1, roca 3).",
  "No se puede atravesar ni terminar en una casilla ocupada por otra unidad.",
  "Una intención de movimiento a una casilla no alcanzable se rechaza con un código de error y no cambia el estado.",
  "Mover y después atacar en la misma activación está permitido; el coste en UT del movimiento es fijo, independiente de la distancia (DEC-015)."],
 ["REQ-001","REQ-050"], ["ANA-003","DEC-015"], "Funcionaba (MasterMovement). La IA movía mutando el tablero sin evento."),
("REQ-004","combate-dos-fases","reglas","must","1","Combate en dos fases",
 "El ataque se resuelve con una función de impacto (multiplicador por ATQ−DEF y tirada) y una función de daño (FUE + fuerza del arma − RES, mínimo 1, por el multiplicador, con crítico y roce), parametrizadas por datos.",
 ["Impacto simple: max(0.1, 1 + 0.1·(ATQ−DEF) + (r1−0.5)).",
  "Daño simple: max(1, FUE + fuerzaArma − RES) · impacto; r2 ≥ 0.9 crítico ×2, r2 ≤ 0.1 roce ×0.5; la variante 'alta' usa 2·FUE, ×4 y ×0.1.",
  "Umbrales y multiplicadores de crítico/roce, coeficiente de FUE y atributos ofensivo/defensivo son parámetros de datos, no constantes de código.",
  "Una unidad muere cuando su daño acumulado ≥ VIT.",
  "Daño y VIT son enteros en escala ×100 (VIT 2 = 200 PV); cada daño se redondea a entero al aplicarse; la interfaz muestra 121, nunca 1,21 (DEC-018).",
  "El resultado informa explícitamente de crítico y roce.",
  "Las tiradas usadas quedan registradas en el evento AtaqueResuelto.",
  "Tests golden reproducen las fórmulas con tiradas fijadas."],
 ["REQ-005","REQ-013"], ["ANA-004","DEC-007","DEC-018"], "Funcionaba. La escala de daño era double y la UI lo mostraba ×100; el crítico nunca se informaba."),
("REQ-005","alcances-areas","reglas","must","1","Alcances y áreas parametrizables",
 "Los alcances de armas, hechizos y apoyos y las áreas de efecto se definen por datos mediante formas parametrizables (cruz con radio mín/máx, rombo Manhattan mín/máx con exclusiones, cuadrado), sin clases por tipo.",
 ["Existen al menos las formas que reproducen los alcances originales: cuerpo a cuerpo (4 ortogonales), lanza (cruz radio 2, corrigiendo el bug OR) y arco (Manhattan 2–3 sin las diagonales (1,1), 16 casillas).",
  "El área de efecto se centra en la casilla objetivo.",
  "Validación de alcance y listado de casillas alcanzables usan la misma definición (sin divergencias como en la lanza original).",
  "Sin línea de visión: los alcances ignoran el terreno y las unidades interpuestas, como en el original (DEC-014)."],
 [], ["ANA-004","DEC-005","DEC-007","DEC-014"], "Clases CombatKeep con constantes en código; bug de la lanza (alcance casi infinito)."),
("REQ-006","contraataque","reglas","must","1","Contraataque",
 "Tras recibir un ataque, si el defensor sigue vivo y tiene arma de contraataque que alcanza al atacante, contraataca automáticamente una vez; un contraataque nunca provoca otro.",
 ["El contraataque valida el alcance de su propia arma (una daga no responde a un arco).",
  "No hay contraataques encadenados.",
  "El contraataque se registra como evento propio con sus tiradas."],
 ["REQ-004"], ["ANA-004"], "Funcionaba."),
("REQ-007","ataques-preparados","reglas","should","1","Ataques preparados",
 "Las armas con preparación encolan el ataque en la pila de activación (tiempo actual + preparación) y se resuelven al vencer; se anulan si atacante o defensor han muerto o el defensor ha salido del alcance.",
 ["El ataque preparado aparece en la pila de activación visible con su UT.",
  "Al vencer, se resuelve con las mismas funciones que un ataque normal.",
  "Se anula (con evento AtaquePreparadoAnulado y motivo) si el objetivo muere o sale del alcance medido desde la casilla ACTUAL del atacante (DEC-018)."],
 ["REQ-001","REQ-004"], ["ANA-004","DEC-018"], "Funcionaba (OffensiveAction: hacha y cañón; el cañón no cargaba)."),
("REQ-008","apoyos","reglas","must","1","Apoyos",
 "Una unidad con apoyo proyecta un aura sobre su zona de influencia que suma modificadores a los combates de su bando (ofensivos en la casilla del atacante, defensivos en la del defensor).",
 ["Los modificadores pueden afectar a cualquier atributo (no solo ATQ, DEF, FUE) y son datos.",
  "Los apoyos de varias unidades se acumulan.",
  "Al moverse o morir una unidad, su aura se retira de las casillas antiguas.",
  "Los modificadores se calculan como capas; nunca mutan los atributos base."],
 ["REQ-005"], ["ANA-005"], "Funcionaba para auras pasivas; los apoyos activos nunca se creaban (SupportFactory comparaba la clave errónea)."),
("REQ-009","estados-alterados","reglas","must","1","Estados alterados",
 "Los estados se definen en datos como composición de modificadores, efecto periódico opcional (cada N UT) y duración; se instancian por aplicación desde una plantilla.",
 ["Parálisis por defecto: MOV −3 durante 20 UT; veneno: 10 % de VIT cada 10 UT durante 30 UT.",
  "Cada aplicación crea una instancia propia (no compartida entre víctimas) y su duración no crece sin límite.",
  "Los atributos modificados tienen suelo en 0.",
  "Tras cada tick que cause daño se comprueban muertes y fin de partida.",
  "Los estados se replican a todos los clientes mediante eventos."],
 ["REQ-001"], ["ANA-005","DEC-007"], "Funcionaban en un jugador; instancia compartida entre víctimas, noZeroLess sin efecto, no se replicaban en multijugador."),
("REQ-010","hechizos","reglas","should","1","Hechizos",
 "Las unidades pueden lanzar hechizos definidos en datos con coste en PM, tiempo de lanzamiento, probabilidad de fallo, efecto (daño mágico, curación, estado) y efecto de fallo.",
 ["Los PM se descuentan al lanzar; sin PM suficientes la intención se rechaza.",
  "El área se centra en el objetivo.",
  "Efectos de datos: daño mágico max(AM_lanz − AM_obj, 1)·impacto, curación −AM_lanz de daño, solo estado.",
  "Fallo: tirada < probabilidad de fallo aplica el efecto de fallo (ninguno, daño 0.1·AM, muerte).",
  "Un hechizo nunca puede detener el bucle de partida (fallo controlado con evento de error)."],
 ["REQ-004","REQ-009"], ["ANA-005","DEC-007"], "Modelado pero NO funcionaba: CastSpellsProcessor lanzaba UnsupportedOperationException; los PM no se descontaban."),
("REQ-011","muerte-victoria","reglas","must","1","Muerte y condiciones de victoria",
 "La partida termina cuando se cumple su condición de victoria; la de serie es la aniquilación (gana el último bando con unidades). Las condiciones son extensibles por datos.",
 ["Aniquilación implementada y comprobada tras cada suceso.",
  "Al terminar, el servidor emite PartidaTerminada con ganador y motivo a TODOS los clientes.",
  "El esquema admite nuevas condiciones (p. ej. sobrevivir N UT, matar al líder) sin cambiar el protocolo."],
 ["REQ-001"], ["ANA-002","ANA-008"], "Solo SEARCH_AND_DESTROY; el cliente multijugador nunca se enteraba del final."),
("REQ-012","a-por-ellos","reglas","must","1","«¡A por ellos!»",
 "Acción de carga: tirada en el servidor para obtener movimiento extra con probabilidad decreciente (p_n = 0.5·p_{n−1}·0.9, máximo 3 intentos); si falla, penaliza en UT.",
 ["La tirada la hace el servidor y queda registrada.",
  "Probabilidades, intentos y penalización son datos."],
 ["REQ-003","REQ-013"], ["ANA-002","ANA-003","DEC-012"], "Parcial: cableado al botón (GoForAllCommand, fallo = 22 UT) pero la tirada se hacía en el cliente y el límite de 3 intentos no se aplicaba."),
("REQ-013","aleatoriedad-semilla","reglas","must","1","Aleatoriedad con semilla",
 "Toda la aleatoriedad del juego usa un generador pseudoaleatorio con semilla por partida, inyectable en el núcleo de reglas y ejecutado solo en el servidor.",
 ["El generador es reproducible (misma semilla → mismas tiradas) y se inyecta (sin singletons).",
  "Los clientes nunca generan tiradas que afecten al estado.",
  "Cada tirada usada se incluye en el evento de dominio correspondiente."],
 [], ["ANA-004","ANA-007","DEC-008"], "MasterRoll singleton global; algunas tiradas en el cliente."),
("REQ-014","progresion-rango","reglas","must","1","Progresión por rango",
 "Al crear una unidad con un rango, recibe puntos extra de atributo (3/5/7/9/13/17) repartidos según los pesos de su clase de unidad, con RNG con semilla.",
 ["Puntos por rango y pesos por clase son datos.",
  "La suma de pesos se valida (= 1) en el esquema (el MAGICAN original sumaba 0.95).",
  "Cada clase original tiene tabla propia: mago corregido, asesino con tabla propia (no la del soldado) y una clase sanador para druida y curandero (DEC-018).",
  "El reparto se hace en el servidor y el resultado es visible antes de confirmar el ejército."],
 ["REQ-021","REQ-013"], ["ANA-006","DEC-018"], "Funcionaba; pesos de MAGICAN mal sumados; clases cerradas en un enum."),
# ---------------- Contenido y unidades ----------------
("REQ-020","catalogo-data-driven","contenido","must","1","Catálogo de contenido data-driven",
 "Todo el contenido (clases de unidad, unidades, armas, hechizos, estados, apoyos, alcances, terrenos, condiciones de victoria, misiones) se define en un catálogo de datos versionado y validado por un esquema de contenido.",
 ["Ninguna definición de contenido referencia clases de código; solo primitivas parametrizables por clave.",
  "Al cargar se validan esquema y referencias cruzadas; un error produce un mensaje con fichero, ruta y causa, nunca un cierre silencioso.",
  "El catálogo tiene versión y un hash; la partida registra con qué versión se jugó.",
  "Añadir una unidad nueva que reutilice primitivas existentes no requiere tocar código ni recompilar."],
 [], ["ANA-006","DEC-005"], "Semi data-driven (.properties + clases Java por nombre); System.exit(0) ante errores."),
("REQ-021","clase-unidad-datos","contenido","must","1","Clase de unidad en datos",
 "Las clases de unidad (arquetipos de progresión) se definen en el catálogo y se pueden crear nuevas sin código.",
 ["Una clase define nombre, descripción y pesos de progresión por atributo.",
  "Las 6 clases originales (soldado, lancero, arquero, goliat, mago, asesino) existen como datos migrados.",
  "Crear una clase nueva en el editor y usarla en una unidad funciona sin desplegar código."],
 ["REQ-020"], ["ANA-006","DEC-005"], "Enum cerrado MiniType con switch en dos factorías."),
("REQ-022","editor-unidades","contenido","must","1","Editor de unidades",
 "El juego incluye un editor donde un jugador crea, edita, duplica y guarda unidades (atributos base, clase, armas, apoyo, hechizos, coste base, descripción, icono) a partir de las primitivas del catálogo.",
 ["Formulario generado a partir del esquema de contenido, con validación en vivo y mensajes por campo.",
  "Previsualización de la ficha de la unidad y de sus alcances sobre una rejilla.",
  "Permite crear armas y apoyos nuevos combinando primitivas (alcance, función de daño con coeficientes, estado).",
  "Al guardarse válidas, las unidades se publican en el catálogo compartido y aparecen en la creación de ejército de todos los jugadores sin reiniciar el servidor (DEC-016).",
  "El icono y el sprite se eligen de la biblioteca de arte del juego (por clase de unidad).",
  "Una unidad inválida no se puede guardar; el servidor devuelve los errores de validación."],
 ["REQ-020","REQ-023","REQ-024"], ["ANA-006","DEC-005","DEC-012","DEC-016"], "No existía: solo edición manual de .properties y recompilación del JAR."),
("REQ-023","validacion-unidades-servidor","contenido","must","1","Validación de unidades en servidor",
 "El servidor valida toda unidad creada o importada (esquema, referencias, límites de balance) antes de aceptarla en el catálogo de un jugador o en una partida.",
 ["Límites de balance configurables: suma máxima de atributos por coste, rangos por atributo, fuerza máxima de arma.",
  "El servidor revalida los ejércitos de ambos jugadores al empezar la partida (contenido + hash).",
  "Una unidad modificada a mano por un cliente se rechaza con motivo.",
  "Catálogo compartido: cada unidad muestra su autor; editar una unidad publicada crea una versión nueva y los ejércitos guardados conservan la versión que usaban.",
  "Nombres y descripciones con límite de longitud y filtro básico de contenido."],
 ["REQ-020"], ["ANA-008","DEC-003","DEC-016"], "No existía; el host ni siquiera revalidaba el ejército del rival."),
("REQ-024","coste-puntos","contenido","must","1","Coste en puntos",
 "Cada unidad tiene un coste en puntos = coste base × multiplicador del rango (1.0/1.2/1.6/1.8/2.0/2.5), usado para componer ejércitos.",
 ["Multiplicadores por rango son datos.",
  "Para unidades creadas por jugadores, el coste base mínimo se deriva de sus atributos y acciones con una fórmula de datos (point-buy); el creador no puede declarar un coste inferior.",
  "El coste mostrado en el cliente coincide con el calculado en el servidor."],
 ["REQ-020"], ["ANA-006","ANA-008"], "Coste declarado en .properties; sin relación con la potencia real."),
("REQ-025","migracion-contenido","contenido","must","1","Migración del contenido original",
 "El contenido original (8 unidades, 8 armas, 2 hechizos, 3 apoyos, 2 estados, 3 alcances, 3 terrenos, 3 misiones) se migra al nuevo catálogo con un script reproducible, usando los valores de la ruta data-driven.",
 ["Script de migración .properties → formato del catálogo, versionado y con test.",
  "Las unidades que no cargaban (Curandero, Cañón) quedan corregidas y marcadas.",
  "Informe de migración con las diferencias respecto a los valores hardcodeados descartados."],
 ["REQ-020"], ["ANA-006","DEC-007"], "Dos rutas de creación con valores distintos (datos frente a CombatActionFactory)."),
("REQ-026","ficha-enciclopedia","contenido","could","2","Ficha de enciclopedia autogenerada",
 "Cada unidad del catálogo, incluidas las creadas por jugadores, tiene una ficha de enciclopedia generada a partir de sus datos, ampliable con texto propio.",
 ["Ficha generada con atributos, acciones, alcances y apoyo.",
  "Los textos de helper.db (5 fichas, ambientación, créditos) se migran como contenido inicial."],
 ["REQ-020"], ["ANA-009"], "Enciclopedia en serialización Java (helper.db), dos copias divergentes."),
# ---------------- Multijugador ----------------
("REQ-030","servidor-autoritativo","multijugador","must","1","Servidor autoritativo",
 "Un servidor dedicado ejecuta el núcleo de reglas y custodia el estado de cada partida; los clientes solo envían intenciones y reciben eventos de dominio y proyecciones de estado.",
 ["Toda intención se valida en el servidor: turno, propiedad de la unidad, alcance, coste y estado.",
  "Una intención inválida se rechaza con código de error y no altera el estado.",
  "Cada sala procesa sus intenciones de forma secuencial y atómica (sin condiciones de carrera).",
  "Un cliente modificado no puede alterar resultados (test con cliente falso)."],
 ["REQ-035"], ["ANA-007","DEC-003"], "P2P sobre Google Talk con el jugador anfitrión como 'servidor' y confianza en el cliente."),
("REQ-031","lobby-salas","multijugador","must","1","Lobby y salas",
 "Los jugadores ven un lobby con salas abiertas, pueden crear una partida (pública o privada con código de invitación), unirse a una y ver quién está conectado.",
 ["Crear sala pública o privada; unirse por lista o por código.",
  "La lista de salas se actualiza en tiempo real.",
  "Un jugador no puede estar en dos partidas activas a la vez."],
 ["REQ-030","REQ-038"], ["ANA-008"], "El lobby era la lista de contactos de Gmail; solo se podía retar a un contacto."),
("REQ-032","preparacion-partida","multijugador","must","1","Preparación de partida",
 "La preparación es una máquina de estados explícita en el servidor: LOBBY → INVITADO → ACEPTADO → EJÉRCITOS → MAPA → DESPLIEGUE → LISTOS → EN_PARTIDA → TERMINADA, con cancelación, rechazo y tiempo límite en cada estado.",
 ["Cada transición la dispara un evento tipado; no hay invocación por reflexión.",
  "Rechazo o cancelación devuelven a ambos jugadores al lobby (ninguno queda bloqueado).",
  "Tiempo límite configurable por fase con resolución definida."],
 ["REQ-030","REQ-031"], ["ANA-008","DEC-003"], "Autómata lineal por reflexión, sin cancelación ni timeout; el anfitrión quedaba bloqueado si el rival rechazaba."),
("REQ-033","ejercito-validado","multijugador","must","1","Creación de ejército validada",
 "Cada jugador compone su ejército con unidades del catálogo (originales y propias) dentro del presupuesto; el servidor valida la composición.",
 ["Presupuesto por defecto 100 puntos, configurable por sala o misión.",
  "Reglas de composición en datos: presupuesto, mínimo y máximo de unidades, límite por rango alto (héroes) y por clase.",
  "El cliente previsualiza; el servidor decide. Cerrar la ventana no salta la validación."],
 ["REQ-024","REQ-032"], ["ANA-008"], "Única regla (presupuesto) comprobada solo en la UI y evitable."),
("REQ-034","despliegue-zonas","multijugador","should","1","Despliegue por zonas",
 "Antes de empezar, cada jugador coloca sus unidades en su zona de despliegue del mapa; el servidor valida las posiciones.",
 ["Solo casillas transitables, libres y dentro de la zona propia.",
  "Opción de despliegue automático.",
  "El rival no ve el despliegue hasta que ambos confirman."],
 ["REQ-032","REQ-051"], ["ANA-008","ANA-003"], "Solo despliegue automático con errores de índice."),
("REQ-035","protocolo-versionado","multijugador","must","1","Protocolo versionado",
 "Cliente y servidor se comunican por WebSocket con mensajes tipados validados por esquema; cada mensaje lleva versión de protocolo, identificador de partida y número de secuencia.",
 ["Esquemas compartidos (Zod) para intenciones, eventos y errores.",
  "Los mensajes referencian entidades por ID, nunca por objetos serializados del motor.",
  "Un mensaje con versión incompatible o malformado se rechaza sin afectar a la sala."],
 [], ["ANA-007","DEC-004"], "XML de XStream 1.3 (deserialización arbitraria, RCE) dentro de mensajes de chat XMPP."),
("REQ-036","desconexion-reconexion","multijugador","must","1","Desconexión y reconexión",
 "El servidor detecta desconexiones, mantiene la partida durante una ventana de reconexión y permite al jugador volver al punto exacto.",
 ["Heartbeat y estado 'desconectado' visible para el rival.",
  "Reconexión dentro de la ventana (configurable, p. ej. 120 s) con instantánea + eventos posteriores.",
  "Al expirar: política configurable (derrota por abandono por defecto)."],
 ["REQ-030","REQ-039"], ["ANA-007"], "No existía gestión de desconexión."),
("REQ-037","chat","multijugador","should","1","Chat",
 "Chat de texto en el lobby y dentro de cada partida, servido por el propio servidor.",
 ["Mensajes de partida visibles solo para sus jugadores.",
  "Límite de longitud y de frecuencia.",
  "El chat no depende de servicios de terceros."],
 ["REQ-030"], ["ANA-007","ANA-008"], "Chat 1:1 de Google Talk; no había chat dentro de la partida."),
("REQ-038","cuentas","multijugador","must","1","Cuentas",
 "Los jugadores se identifican desde el MVP mediante OAuth (Google y Discord); el juego no gestiona contraseñas propias ni de terceros.",
 ["Inicio de sesión con Google y con Discord; sesión con token con caducidad; alias visible elegido por el jugador.",
  "Sin modo invitado en el MVP.",
  "Proveedor de identidad de pruebas habilitado solo en el entorno de test (E2E de dos jugadores sin cuentas reales).",
  "Las unidades creadas quedan ligadas a la cuenta del autor."],
 [], ["ANA-008","DEC-017"], "Login con la contraseña de Gmail pasada por línea de comandos."),
("REQ-039","registro-eventos-repeticion","multijugador","should","1","Registro de eventos y repetición",
 "Cada partida guarda su semilla, versión de catálogo, intenciones aceptadas y eventos de dominio; con ello se puede reproducir la partida.",
 ["Reproducir el registro sobre el núcleo de reglas da el mismo estado final (test).",
  "El registro es independiente de la proyección de estado de red (Colyseus Schema no es la fuente de verdad).",
  "Visor de repetición básico (paso a paso)."],
 ["REQ-013","REQ-030"], ["ANA-007","DEC-009"], "GameBackUp: esqueleto que no funcionaba."),
# ---------------- Un jugador ----------------
("REQ-040","partida-contra-ia","unjugador","must","1","Partida contra IA",
 "Un jugador puede jugar contra la IA usando el mismo servidor y protocolo; la IA es un cliente más que envía intenciones.",
 ["No existe una ruta de código separada para un jugador.",
  "La IA no muta el estado directamente.",
  "La IA respeta los mismos tiempos límite que un humano."],
 ["REQ-030","REQ-041"], ["ANA-009","DEC-003"], "Funcionaba con ruta propia (OnePlayerPlugCommunication); la IA mutaba el tablero."),
("REQ-041","ia-heuristica","unjugador","must","1","IA heurística",
 "IA básica: si hay enemigo a alcance ataca al de menor vida restante; si no, se acerca al enemigo más cercano; usa su mejor acción disponible.",
 ["Reproduce como mínimo la heurística original (SimpleBrain).",
  "Considera arma primaria y secundaria y hechizos.",
  "Arquitectura por funciones de valoración ampliable (utility AI) sin cambiar el protocolo."],
 ["REQ-040"], ["ANA-009"], "SimpleBrain: siempre arma primaria; no atacaba si la primaria era un hechizo; bloqueaba el bucle 1,5 s."),
("REQ-042","misiones-datos","unjugador","could","2","Misiones en datos",
 "Misiones definidas en el catálogo: mapa, ejércitos, zonas, condición de victoria, presupuesto, textos de introducción.",
 ["Las 3 misiones originales (placeholders) se sustituyen por misiones con contenido real.",
  "Una misión nueva se crea solo con datos."],
 ["REQ-020","REQ-011","REQ-051"], ["ANA-008"], "3 misiones idénticas (mismo mapa y ejército), títulos cruzados."),
# ---------------- Mapas ----------------
("REQ-050","terreno-datos","mapas","must","1","Terreno data-driven",
 "Los tipos de terreno se definen en datos con propiedades de juego: coste de paso, transitable y etiquetas (sin línea de visión, DEC-014).",
 ["Terrenos de serie: hierba (1), árbol (1), roca (3).",
  "Añadir un terreno no requiere código.",
  "Un único sistema de coordenadas documentado (x hacia la derecha, y hacia abajo)."],
 ["REQ-020"], ["ANA-003","DEC-010","DEC-014"], "Tres taxonomías incompatibles (TypeField, bitmask, MapTools); ejes contradictorios."),
("REQ-051","mapas-tiled","mapas","must","1","Mapas en formato Tiled",
 "Los mapas son ficheros JSON de Tiled con capas de terreno, objetos y zonas de despliegue, y admiten tamaños no cuadrados.",
 ["Carga y validación de mapas Tiled JSON en el servidor.",
  "Al menos 3 mapas jugables en el MVP, incluido el 10×10 original migrado.",
  "Las zonas de despliegue se leen del mapa."],
 ["REQ-050"], ["ANA-003","DEC-010"], "Mapas .properties 10×10 escritos a mano; los no cuadrados fallaban."),
("REQ-052","generador-procedural","mapas","could","2","Generador procedural",
 "Generador de mapas con semilla basado en el algoritmo de MapTools (montañas agrupadas, zonas de despliegue, 1–4 caminos garantizados, río con puentes) con verificación de conectividad.",
 ["Misma semilla → mismo mapa.",
  "Conectividad entre zonas de despliegue garantizada por BFS.",
  "Simetría opcional para equidad."],
 ["REQ-050","REQ-051"], ["ANA-003","DEC-010"], "4 generadores: solo SimpleMapGenerator estaba en uso (mapa multijugador 17×17, ruido casi uniforme); MapTools era el único que garantizaba mapas jugables y no estaba integrado."),
# ---------------- Interfaz ----------------
("REQ-060","tablero-resaltados","interfaz","must","1","Tablero con resaltados",
 "El cliente dibuja el campo de batalla y resalta la unidad activa, las casillas alcanzables, el alcance del arma seleccionada y el aura de apoyo al pasar el ratón.",
 ["Selección de acción → resaltado → clic en casilla/objetivo → intención.",
  "Los resaltados se calculan con el núcleo de reglas compartido (mismo resultado que el servidor).",
  "Las animaciones de movimiento siguen la ruta del evento."],
 ["REQ-003","REQ-005"], ["ANA-009"], "JBattelField Swing: casillas de 30 px de color plano."),
("REQ-061","pila-visible","interfaz","must","1","Pila de activación visible",
 "La interfaz muestra los próximos sucesos de la pila de activación (al menos 5) con icono, nombre y UT; al pasar el ratón se resalta la unidad en el tablero.",
 ["Se actualiza tras cada evento.",
  "Distingue activaciones, ataques preparados y ticks de estado."],
 ["REQ-001"], ["ANA-009"], "ActivationStackPanel (5 próximos) funcionaba."),
("REQ-062","barra-coste-ut","interfaz","should","1","Barra de coste en UT",
 "Barra que muestra el coste en UT gastado en la activación, el de la acción seleccionada (previsualización) y el máximo de referencia.",
 ["La previsualización usa la fórmula del núcleo de reglas con la INI de la unidad."],
 ["REQ-002"], ["ANA-009"], "DummyGraphicsUnitTimeComponent funcionaba."),
("REQ-063","ficha-unidad","interfaz","must","1","Ficha de unidad",
 "Panel con atributos, daño/VIT, PM, estados activos, acciones y apoyo de la unidad activa o señalada.",
 ["Muestra atributos efectivos (con modificadores) y base.",
  "Muestra estados activos con duración restante."],
 [], ["ANA-009"], "JMiniInfo funcionaba."),
("REQ-064","registro-combate","interfaz","must","1","Registro de combate no bloqueante",
 "Los resultados de combate se muestran en un registro desplazable y notificaciones breves, sin diálogos modales que detengan la partida.",
 ["Cada entrada muestra atacante, objetivo, tiradas, impacto, daño, crítico/roce y contraataque.",
  "La partida nunca espera a que un jugador cierre un diálogo para continuar el turno del rival."],
 [], ["ANA-009"], "CombatInformationDialog modal que bloqueaba el bucle de juego."),
("REQ-065","arte-pixel-art","interfaz","must","1","Arte pixel art generado con IA",
 "El juego tiene desde la iteración 1 una dirección de arte pixel art propia: tiles de terreno, sprites de unidad por clase (con variantes por bando), iconos de acciones, estados y apoyos, y piezas de interfaz, generados con IA y curados con una hoja de estilo.",
 ["Hoja de estilo aprobada por Miki (paleta, tamaño de tile, perspectiva, contorno) antes de producir en serie.",
  "Cobertura mínima: 3 terrenos con transiciones (auto-tiling), 1 sprite por clase de unidad original (y sanador) en dos colores de bando, iconos de todas las acciones, estados y apoyos del catálogo.",
  "Biblioteca de arte versionada con manifiesto (id, ruta, uso); el editor de unidades permite elegir sprite e icono de ella.",
  "Sin assets de terceros con licencia dudosa; ningún sprite del juego original."],
 ["REQ-060"], ["ANA-010","DEC-011","DEC-019"], "Sprites estilo RPG Maker duplicados y con posible riesgo de licencia; no se reutilizan."),
# ---------------- No funcionales ----------------
("REQ-070","web-sin-instalacion","nfr","must","1","Web sin instalación",
 "El juego se juega desde un navegador de escritorio actual sin instalación; la interfaz funciona a partir de 1280×720.",
 ["Chrome, Firefox y Safari actuales.",
  "Dos jugadores en dos navegadores distintos completan una partida."],
 [], ["DEC-002"], "Aplicación de escritorio Java 6 + Swing."),
("REQ-071","seguridad","nfr","must","1","Seguridad",
 "Toda entrada externa (mensajes, unidades, mapas) se valida por esquema; no se deserializan objetos arbitrarios; las credenciales se guardan con hash.",
 ["Prohibida la deserialización de clases arbitrarias.",
  "Límites de tamaño y frecuencia de mensajes.",
  "Sin contraseñas propias (OAuth, DEC-017); tokens con caducidad; secretos OAuth fuera del repositorio."],
 ["REQ-035"], ["ANA-011","DEC-004"], "XStream 1.3 sobre datos del rival (RCE); contraseña de Gmail por CLI."),
("REQ-072","calidad-evidencias","nfr","must","1","Calidad y evidencias",
 "Cada historia de usuario tiene casos de test de happy path y de error con data sets y evidencias de ejecución (capturas Playwright, logs) en tests/evidence y un informe HTML.",
 ["Tests unitarios del núcleo de reglas con cobertura de todas las fórmulas.",
  "Tests de determinismo (semilla + intenciones → mismos eventos).",
  "Tests de protocolo con cliente falso (intenciones inválidas, mensajes duplicados, desorden, desconexión).",
  "E2E de dos jugadores con capturas."],
 [], ["DEC-009"], "Tests casi inexistentes (JUnit 3, sin aserciones)."),
("REQ-073","build-reproducible","nfr","must","1","Build reproducible",
 "Monorepo con un único build reproducible, dependencias fijadas, UTF-8 y CI que ejecuta lint, tests y build en cada push.",
 ["Un comando instala y arranca el entorno de desarrollo completo.",
  "Sin rutas absolutas ni dependencias del directorio de trabajo."],
 [], ["DEC-002"], "Maven multi-módulo roto, repos Codehaus caídos, encoding windows-1256, run_perfectday.sh con rutas de otra máquina."),
("REQ-074","despliegue-contenedores","nfr","should","1","Despliegue en contenedores",
 "El servidor y el cliente se despliegan con Docker Compose con healthcheck; un único host pequeño basta para el MVP.",
 ["docker compose up levanta servidor, cliente estático y base de datos.",
  "Healthcheck del servidor verificable."],
 ["REQ-073"], ["DEC-002"], "No existía despliegue."),
# ---------------- La Senda (Ola 3 del roadmap, ESP-008) ----------------
("REQ-075","la-senda","unjugador","should","2","La Senda (modo roguelite)",
 "El juego ofrece un modo de un jugador en el que una compañía persistente recorre una senda de paradas generada con una semilla, encadenando batallas contra la IA durante varios días y noches, con heridas, galones, botín, reloj de la senda, luz, provisiones, penalizaciones y derrota definitiva.",
 ["Misma semilla, misma compañía y mismas decisiones producen la misma senda.",
  "Las unidades conservan atributos, heridas, galones, cicatrices y aflicciones entre batallas.",
  "El reloj de la senda recorre varios días; la luz de cada batalla ajusta atributos por afinidad.",
  "Las provisiones son el único recurso: pagan el mercado y los descansos.",
  "La derrota en una batalla termina la senda.",
  "La senda se guarda sola y se puede continuar tras cerrar el navegador.",
  "Todo el contenido (compañías, reliquias, afinidades, penalizaciones, encuentros, rivales, números) está en datos."],
 ["REQ-040","REQ-041"], ["ESP-008","ESP-009","DEC-054","DEC-055","DEC-059","DEC-060","DEC-061"], "No existía en el juego original."),
]

PRIO = {"must": "Must", "should": "Should", "could": "Could"}

def wrap_list(items, indent):
    lines = []
    for i, it in enumerate(items):
        w = textwrap.wrap(it, width=78)
        first = ("- " + w[0])
        lines.append(first if i == 0 and indent == "" else first)
        for cont in w[1:]:
            lines.append("  " + cont)
    return lines

def render(r):
    rid, slug, area, prio, it, title, desc, crit, deps, rel, origen = r
    fm = ["---", f"id: {rid}", "type: requisito", f"title: {json.dumps(title, ensure_ascii=False)}", "status: borrador",
          f"tags: [requisito, {area}, prioridad-{prio}, iteracion-{it}]", "relations:"]
    if deps:
        fm.append(f"  depends_on: [{', '.join(deps)}]")
    fm.append(f"  related: [{', '.join(rel)}]")
    fm.append("---")
    pad = " " * 14
    body = [f"# {rid} — {title}", "", "```text",
            f"ID:           {rid}",
            f"Título:       {title}"]
    dw = textwrap.wrap(desc, width=70)
    body.append(f"Descripción:  {dw[0]}")
    body += [pad + l for l in dw[1:]]
    for i, c in enumerate(crit):
        cw = textwrap.wrap(c, width=68)
        prefix = "Criterios:    - " if i == 0 else pad + "- "
        body.append(prefix + cw[0])
        body += [pad + "  " + l for l in cw[1:]]
    if deps:
        body.append(f"Dependencias: {', '.join(deps)}")
    body.append("```")
    body += ["", f"- **Prioridad (MoSCoW):** {PRIO[prio]} · **Iteración de desarrollo:** {it}",
             f"- **Área:** {AREAS[area]}",
             f"- **En el juego original:** {origen}",
             f"- **Relacionado:** {', '.join('[[' + x + ']]' for x in rel)}", ""]
    return "\n".join(fm + [""] + body)

def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if re.match(r"REQ-\d{3}-.*\.md$", f):
            os.remove(os.path.join(OUT, f))
    for r in R:
        with open(os.path.join(OUT, f"{r[0]}-{r[1]}.md"), "w", encoding="utf-8") as fh:
            fh.write(render(r))
    # INDEX
    idx = ["---", "id: REQ-INDEX", "type: indice", "title: Índice de requisitos", "status: vigente",
           "tags: [indice, requisitos]", "relations:", "  refines: [OKF-INDEX]",
           "  related: [FEAT-001, ESP-003]", "---", "",
           "# Requisitos de la nueva versión de PerfectDay", "",
           "Generado por `tools/gen_requisitos.py` (fuente de verdad: editar allí y regenerar).",
           "Prioridad MoSCoW e iteración de desarrollo en cada requisito. Matriz de features: [[FEAT-001]].", ""]
    tot = {}
    for a, name in AREAS.items():
        rs = [r for r in R if r[2] == a]
        idx.append(f"## {name}")
        idx.append("")
        idx.append("| ID | Título | Prioridad | Iteración |")
        idx.append("|---|---|---|---|")
        for r in rs:
            idx.append(f"| [{r[0]}]({r[0]}-{r[1]}.md) | {r[5]} | {PRIO[r[3]]} | {r[4]} |")
            tot[(r[3], r[4])] = tot.get((r[3], r[4]), 0) + 1
        idx.append("")
    n1 = sum(1 for r in R if r[4] == "1")
    idx += ["## Resumen", "",
            f"- Total: {len(R)} requisitos; iteración 1: {n1}; iteración 2: {len(R)-n1}.",
            f"- Must: {sum(1 for r in R if r[3]=='must')} · Should: {sum(1 for r in R if r[3]=='should')} · Could: {sum(1 for r in R if r[3]=='could')}.", ""]
    with open(os.path.join(OUT, "INDEX.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(idx))
    print(f"{len(R)} requisitos generados en {OUT}")

if __name__ == "__main__":
    main()
