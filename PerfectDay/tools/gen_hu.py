#!/usr/bin/env python3
"""Genera las historias de usuario de la iteración 1 (okf/hu/HU-*.md + okf/hu/INDEX.md) y sus casos de test
(tests/cases/TC-1NN-*.md, rango TC-100..TC-299) desde una definición única (fuente de verdad).

Uso: python3 tools/gen_hu.py  (desde cualquier directorio)
Formato: plantilla oficial HU + frontmatter del estándar del proyecto (DEC-013).
Los TC generados son definiciones para fases futuras (status: borrador, tag pendiente-implementacion):
tests/run_tests.py no los ejecuta, solo los lista como "pendiente de implementación".
Idempotente: borra y regenera okf/hu/HU-*.md y tests/cases/TC-[12]NN-*.md; nunca toca TC-001..TC-099.
"""
import glob, json, os, re, textwrap, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "okf", "hu")
CASES = os.path.join(ROOT, "tests", "cases")
REQS = os.path.join(ROOT, "okf", "requisitos")
TC_START = 100
TC_MAX = 299

EPICAS = {
    "reglas": "Núcleo de reglas",
    "contenido": "Contenido y creación de unidades",
    "mapas": "Campo de batalla y mapas",
    "multijugador": "Multijugador",
    "unjugador": "Un jugador e IA",
    "interfaz": "Interfaz de partida",
    "plataforma": "Plataforma y calidad",
}

# hito: (nombre, fase, especificación, iteración de las HU del hito)
HITOS = {
    "H1": ("Simulación determinista", "F1", "ESP-003", "1"),
    "H2": ("Vertical slice", "F2", "ESP-003", "1"),
    "H3": ("Alfa jugable", "F3", "ESP-003", "1"),
    "H4": ("Creación de unidades", "F4", "ESP-003", "1"),
    "H5": ("Iteración cerrada", "F5", "ESP-003", "1"),
    "S": ("La Senda", "R1 a R3", "ESP-009", "2"),
    "S2": ("La Senda v2", "R1 a R3", "ESP-012", "2"),
}
# Hitos cuyas HU no llevan casos generados (los escriben a mano sus carriles).
HITOS_SIN_TC = {"S": "TC-440..TC-579, escritos por los carriles de [[ESP-009]] §7",
                "S2": "TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5"}

NIVELES = {
    "u": ("unitario", "unitario (Vitest sobre el paquete afectado, sin red ni UI)",
          "log y JSON de Vitest con las aserciones del caso"),
    "i": ("integracion", "integración (Vitest con servidor real en memoria y cliente falso de protocolo)",
          "log de mensajes enviados/recibidos por el cliente falso y JSON de resultados"),
    "e": ("e2e", "E2E (Playwright con dos navegadores y proveedor OAuth falso)",
          "capturas Playwright (inicio, punto clave, fin), traza y log de consola"),
}


def H(id, slug, epica, hito, titulo, actor, accion, beneficio, desc, escenario, happy, errores,
      criterios, reqs, mand=(), weak=(), rel=(), tcs=()):
    return dict(id=id, slug=slug, epica=epica, hito=hito, titulo=titulo, actor=actor, accion=accion,
                beneficio=beneficio, desc=desc, escenario=escenario, happy=happy, errores=errores,
                criterios=list(criterios), reqs=list(reqs), mand=list(mand), weak=list(weak),
                rel=list(rel), tcs=list(tcs))


def T(camino, nivel, titulo, datos, pasos, esperado):
    """camino: 'h' (camino feliz) | 'e' (camino de error); nivel: 'u' | 'i' | 'e'."""
    return dict(camino=camino, nivel=nivel, titulo=titulo, datos=datos, pasos=pasos, esperado=esperado)


HU = [
# ======================================================================= Núcleo de reglas
H("HU-001", "jugar-segun-pila-de-activacion", "reglas", "H1", "Jugar según la pila de activación",
  "Jugador",
  "activa sus unidades en el orden que marca la pila de activación, sin rondas fijas",
  "que las unidades rápidas actúen más a menudo y el ritmo de la partida sea el del juego original",
  "El núcleo de reglas mantiene una pila de activación de sucesos ordenados por UT (activaciones, ataques preparados, ticks y fin de estados alterados). En cada paso se procesa el suceso de menor UT y, si es una activación, el jugador propietario mueve su unidad. Al morir una unidad se retiran todos sus sucesos.",
  "Partida 1v1 con varias unidades por bando; el servidor autoritativo anuncia qué suceso procesa y el jugador activo actúa con su unidad.",
  "Los sucesos se extraen en orden ascendente de UT con desempate estable por secuencia de inserción; la unidad activa coincide con la anunciada; al terminar su activación se reprograma en tiempo actual + coste del turno.",
  "Si un cliente intenta actuar con una unidad que no es la activa, la intención se rechaza con código de error y el estado no cambia. Si una unidad muere, sus activaciones y ataques preparados desaparecen de la pila y nunca se procesan.",
  ["Orden ascendente por (UT, secuencia de inserción) en todos los casos de empate.",
   "Cada suceso tiene identificador estable y el servidor anuncia cuál se procesa.",
   "La muerte de una unidad elimina de la pila todos sus sucesos.",
   "Misma semilla e intenciones producen el mismo orden de sucesos."],
  ["REQ-001"], rel=["DEC-006", "DEC-009", "ESP-002"],
  tcs=[T("h", "u", "La pila de activación procesa los sucesos por UT con desempate estable",
         "Estado con 3 unidades: A (próxima activación en UT 10), B (UT 10, insertada después) y C (UT 7); un ataque preparado en UT 12.",
         "Llamar repetidamente a advance() y registrar el orden de sucesos procesados.",
         "Orden C(7), A(10), B(10), ataque preparado(12); cada suceso con su identificador estable."),
       T("e", "u", "Al morir una unidad se eliminan de la pila sus activaciones y ataques preparados",
         "Estado con la unidad D con activación en UT 15 y un ataque preparado en UT 18; D recibe daño ≥ VIT en UT 9.",
         "Aplicar el evento de muerte de D y seguir avanzando la pila.",
         "Ningún suceso de D se procesa tras su muerte; la pila no contiene ya identificadores de D.")]),

H("HU-002", "pagar-coste-ut-con-iniciativa", "reglas", "H1", "Pagar el coste en UT con la iniciativa",
  "Jugador",
  "elige acciones cuyo coste en UT se abarata según la iniciativa de su unidad",
  "valorar la iniciativa como atributo táctico y saber cuándo volverá a actuar cada unidad",
  "Cada acción tiene un coste base en UT definido en datos (mover 10, combatir 12, esperar 5, conjurar 8) que la iniciativa abarata con la fórmula original. El servidor autoritativo calcula el coste total del turno e ignora cualquier coste declarado por el cliente.",
  "Durante su activación el jugador mueve y ataca; al terminar, la unidad se reprograma en la pila de activación.",
  "El coste de cada acción sigue coste(base, INI) = trunc(base/2 + max(0, base/2 − (INI<2 ? 0 : floor(INI)))) y la siguiente activación queda en tiempo actual + coste del turno.",
  "Si el cliente envía un coste distinto, se ignora y se usa el calculado por el servidor. Ninguna operación modifica el tiempo actual compartido (UT inmutable).",
  ["Mover con INI 1 cuesta 10 UT, con INI 3 cuesta 7 UT y con INI ≥ 5 cuesta 5 UT.",
   "Los costes base se leen del catálogo de contenido, no del código.",
   "El coste declarado por un cliente no influye en la reprogramación."],
  ["REQ-002"], mand=["HU-001"], rel=["DEC-006", "DEC-015"],
  tcs=[T("h", "u", "El coste en UT aplica la fórmula de iniciativa sobre los costes base",
         "Tabla golden: mover base 10 con INI 1, 3, 5 y 7; combatir base 12 con INI 2; esperar base 5 con INI 0.",
         "Calcular coste(base, INI) para cada fila y la reprogramación de una unidad que mueve y combate.",
         "Resultados 10, 7, 5, 5, 10 y 5; la siguiente activación = tiempo actual + suma de costes."),
       T("e", "i", "El servidor ignora el coste en UT declarado por el cliente",
         "Sala en memoria con una unidad de INI 3; el cliente falso envía Move con un campo de coste declarado de 1 UT.",
         "Enviar la intención y leer el evento ActivationEnded.",
         "La reprogramación usa 7 UT (calculado por el servidor), nunca 1; el tiempo actual compartido no cambia.")]),

H("HU-003", "tiradas-con-semilla-en-servidor", "reglas", "H1", "Tiradas reproducibles con semilla en el servidor",
  "Jugador",
  "juega sabiendo que todas las tiradas las hace el servidor autoritativo con una semilla por partida",
  "confiar en que ningún rival manipula la aleatoriedad y poder reproducir cualquier partida",
  "Toda la aleatoriedad (impacto, daño, crítico, roce, hechizos, «¡A por ellos!», progresión por rango) sale de un generador pseudoaleatorio con semilla por partida, inyectado en el núcleo de reglas y ejecutado solo en el servidor. Cada tirada usada viaja en el evento de dominio correspondiente.",
  "Al crear la partida el servidor fija la semilla; durante la partida los clientes solo reciben las tiradas ya hechas dentro de los eventos.",
  "Con la misma semilla y las mismas intenciones, dos ejecuciones producen exactamente las mismas tiradas y los mismos eventos.",
  "Un cliente que envíe una tirada propia ve su campo ignorado o la intención rechazada por esquema; no existe ningún singleton de aleatoriedad.",
  ["El generador se inyecta en decide()/advance() (sin estado global).",
   "Misma semilla → mismas tiradas en 1000 ejecuciones.",
   "Cada tirada usada aparece en su evento de dominio."],
  ["REQ-013"], rel=["DEC-008", "DEC-009"],
  tcs=[T("h", "u", "Misma semilla e intenciones producen las mismas tiradas y eventos",
         "Semilla fija 42; guion de 20 intenciones de ataque entre dos unidades originales del catálogo migrado.",
         "Ejecutar el guion dos veces sobre el núcleo de reglas con generadores nuevos de semilla 42 y comparar los eventos.",
         "Las dos listas de eventos son idénticas, incluidas todas las tiradas registradas."),
       T("e", "i", "Una tirada enviada por el cliente no afecta al estado",
         "Sala en memoria; el cliente falso envía Attack con un campo extra rolls=[0.99, 0.99].",
         "Enviar la intención y comparar con la ejecución de referencia de la misma semilla.",
         "La intención se rechaza por esquema o el campo se descarta; las tiradas del evento AtaqueResuelto son las del servidor.")]),

H("HU-004", "mover-unidad", "reglas", "H1", "Mover una unidad por el campo de batalla",
  "Jugador",
  "mueve su unidad activa a una casilla alcanzable según su MOV y el terreno",
  "posicionarse para atacar, apoyar o huir",
  "El núcleo de reglas calcula las casillas alcanzables con conectividad 4-vecinos y coste de paso de terreno en datos, sin atravesar ni terminar en casillas ocupadas. El coste en UT del movimiento es fijo e independiente de la distancia; tras moverse la unidad puede atacar en la misma activación.",
  "La unidad activa del jugador se mueve a una casilla del rango resaltado y la ruta viaja en el evento UnidadMovida.",
  "La intención Move a una casilla alcanzable produce UnidadMovida con la ruta calculada por el núcleo de reglas y el coste fijo de movimiento.",
  "Una intención Move a una casilla no alcanzable, ocupada o fuera del campo de batalla se rechaza con código de error y el estado no cambia.",
  ["Casillas alcanzables calculadas con coste de terreno (hierba 1, árbol 1, roca 3 por defecto).",
   "No se atraviesan ni se ocupan casillas con otra unidad.",
   "Coste en UT fijo, independiente de la distancia (DEC-015).",
   "Mover y después atacar en la misma activación está permitido."],
  ["REQ-003"], mand=["HU-001", "HU-002", "HU-019"], rel=["DEC-015", "DEC-014"],
  tcs=[T("h", "u", "Una unidad se mueve a una casilla alcanzable y la ruta viaja en el evento",
         "Mapa 5×5 con roca en (2,1); unidad con MOV 3 en (0,0); otra unidad en (0,2).",
         "Calcular casillas alcanzables y decidir Move a (2,0).",
         "Evento UnidadMovida con ruta [(0,0),(1,0),(2,0)] y coste fijo de movimiento; (0,2) y casillas tras la roca con coste > 3 no son alcanzables."),
       T("e", "u", "Mover a una casilla no alcanzable u ocupada se rechaza sin cambiar el estado",
         "Mismo mapa; intenciones Move a (0,2) (ocupada), a (4,4) (coste > MOV) y a (9,9) (fuera del campo).",
         "Llamar a decide() con cada intención.",
         "Tres RuleError con códigos distintos; el estado es idéntico (comparación estructural) al anterior.")]),

H("HU-005", "atacar-unidad-enemiga", "reglas", "H1", "Atacar a una unidad enemiga",
  "Jugador",
  "ataca con un arma de su unidad a un enemigo dentro del alcance",
  "dañar y eliminar al ejército rival",
  "El ataque se resuelve en dos fases (función de impacto y función de daño) parametrizadas por datos, con crítico y roce. Los alcances y áreas de efecto son formas parametrizables (cruz, rombo Manhattan con exclusiones, cuadrado) sin línea de visión. El daño se maneja como entero en escala ×100.",
  "La unidad activa elige arma y objetivo dentro del alcance; el servidor tira y emite AtaqueResuelto con tiradas, impacto, daño y crítico/roce.",
  "Impacto = max(0.1, 1 + 0.1·(ATQ−DEF) + (r1−0.5)); daño = max(1, FUE + fuerzaArma − RES) · impacto con crítico ×2 (r2 ≥ 0.9) y roce ×0.5 (r2 ≤ 0.1); el daño se redondea a entero y se acumula.",
  "Un objetivo fuera de alcance, aliado o inexistente provoca un rechazo con código de error sin consumir UT. La validación de alcance y el listado de casillas alcanzables nunca divergen (bug de la lanza corregido).",
  ["Tests golden reproducen impacto y daño con tiradas fijadas, incluidas las variantes 'alta'.",
   "Cuerpo a cuerpo (4 ortogonales), lanza (cruz radio 2) y arco (Manhattan 2–3 sin (1,1), 16 casillas) reproducidos con primitivas.",
   "El evento AtaqueResuelto informa explícitamente de crítico y roce y contiene las tiradas.",
   "Daño y VIT enteros en escala ×100 (VIT 2 = 200 PV)."],
  ["REQ-004", "REQ-005"], mand=["HU-001", "HU-003", "HU-014"], rel=["DEC-007", "DEC-014", "DEC-018", "ESP-004"],
  tcs=[T("h", "u", "Un ataque dentro de alcance aplica las funciones de impacto y daño golden",
         "Atacante ATQ 3, FUE 1 con espada (fuerza 1); defensor DEF 3, RES 1, VIT 3 (300 PV); tiradas fijadas r1=0.6, r2=0.95.",
         "Decidir Attack contra el defensor adyacente.",
         "Impacto 1.1; daño base max(1, 1+1−1) = 1; crítico ×2 → 2,2 → 220 PV enteros; defensor vivo con 80 PV; evento AtaqueResuelto con crit=true y tiradas [0.6, 0.95]."),
       T("h", "u", "Las formas de alcance originales se reproducen con primitivas",
         "Primitivas: cruz radio 1, cruz radio 2 y Manhattan 2–3 con exclusión (1,1); centro en (5,5) de un campo 11×11.",
         "Listar casillas alcanzables de cada forma y validar ataques a cada casilla listada y a una no listada.",
         "4, 8 y 16 casillas respectivamente; la validación acepta exactamente las listadas (sin divergencias)."),
       T("e", "u", "Atacar fuera de alcance o a un aliado se rechaza sin consumir UT",
         "Arquero (Manhattan 2–3) con un enemigo a distancia 1 y un aliado a distancia 2.",
         "Decidir Attack contra cada uno.",
         "Dos RuleError (FUERA_DE_ALCANCE, OBJETIVO_INVALIDO); sin eventos ni cambio de UT.")]),

H("HU-006", "contraatacar-automaticamente", "reglas", "H1", "Contraatacar automáticamente",
  "Jugador",
  "ve cómo su unidad atacada responde con su arma de contraataque si alcanza al atacante",
  "que atacar tenga riesgo y el posicionamiento importe",
  "Tras recibir un ataque, si el defensor sigue vivo y su arma de contraataque alcanza al atacante, contraataca una vez con sus propias tiradas. Un contraataque nunca provoca otro.",
  "Un soldado atacado cuerpo a cuerpo responde; el mismo soldado atacado por un arquero a distancia 3 no responde.",
  "Tras AtaqueResuelto se emite un evento propio de contraataque con sus tiradas, calculado con las mismas funciones de impacto y daño.",
  "Si el defensor muere o su arma no alcanza al atacante, no hay contraataque; nunca se encadena un segundo contraataque.",
  ["El contraataque valida el alcance de su propia arma (una daga no responde a un arco).",
   "No hay contraataques encadenados.",
   "El contraataque es un evento propio con sus tiradas."],
  ["REQ-006"], mand=["HU-005"], rel=["ANA-004"],
  tcs=[T("h", "u", "Un defensor vivo con alcance contraataca una vez",
         "Dos soldados adyacentes con VIT suficiente; tiradas fijadas sin muerte.",
         "Decidir Attack de A sobre B.",
         "Eventos AtaqueResuelto(A→B) y CounterAttackResolved(B→A) con tiradas propias; ningún tercer evento de combate."),
       T("e", "u", "No hay contraataque sin alcance, con el defensor muerto ni encadenado",
         "Arquero a distancia 3 de un soldado con daga; otro caso con tiradas que matan al defensor.",
         "Decidir los dos ataques.",
         "En ambos casos solo AtaqueResuelto (y UnidadMuerta en el segundo); 0 eventos de contraataque.")]),

H("HU-007", "lanzar-ataque-preparado", "reglas", "H1", "Lanzar un ataque preparado",
  "Jugador",
  "ordena un ataque con un arma de preparación (hacha, cañón) que se resuelve más tarde",
  "jugar con el tiempo: golpes potentes a cambio de esperar y arriesgarse a que el objetivo escape",
  "Las armas con preparación encolan el ataque en la pila de activación en tiempo actual + preparación y se resuelven al vencer con las mismas funciones que un ataque normal. Se anulan si el atacante o el objetivo mueren o si el objetivo sale del alcance medido desde la casilla actual del atacante.",
  "Un goliat prepara un hachazo; el ataque aparece en la pila visible y se resuelve cuando llega su UT.",
  "PreparedAttackQueued con su UT; al vencer, AtaqueResuelto normal (con contraataque si procede).",
  "Si el objetivo muere o se aleja fuera del alcance desde la casilla ACTUAL del atacante, se emite AtaquePreparadoAnulado con motivo y no hay daño.",
  ["El ataque preparado aparece en la pila de activación con su UT.",
   "Al vencer se resuelve con las funciones de impacto y daño normales.",
   "Se anula con evento y motivo si el objetivo muere o sale del alcance (DEC-018)."],
  ["REQ-007"], mand=["HU-001", "HU-005"], weak=["HU-032"], rel=["DEC-018"],
  tcs=[T("h", "u", "Un ataque preparado se encola y se resuelve al vencer",
         "Goliat con hacha (preparación 6 UT) adyacente a un enemigo en tiempo 20.",
         "Decidir Attack con el hacha y avanzar la pila hasta UT 26.",
         "PreparedAttackQueued en UT 26 y, al vencer, AtaqueResuelto con tiradas registradas."),
       T("e", "u", "Un ataque preparado se anula si el objetivo sale del alcance",
         "Mismo escenario; antes de UT 26 el objetivo se mueve a distancia 3.",
         "Avanzar la pila hasta el vencimiento.",
         "Evento AtaquePreparadoAnulado con motivo FUERA_DE_ALCANCE medido desde la casilla actual del atacante; sin daño.")]),

H("HU-008", "beneficiarse-de-apoyos", "reglas", "H1", "Beneficiarse de los apoyos del bando",
  "Jugador",
  "coloca unidades con apoyo para que su aura mejore los combates de su bando",
  "crear formaciones y sinergias entre unidades",
  "Una unidad con apoyo proyecta un aura sobre su zona de influencia que suma modificadores (de cualquier atributo, definidos en datos) a los combates de su bando: ofensivos en la casilla del atacante y defensivos en la del defensor. Los apoyos se acumulan y se calculan como capas que nunca mutan los atributos base.",
  "Un estandarte da +1 ATQ alrededor; un aliado que ataca desde esa zona usa el ATQ modificado.",
  "El combate usa los atributos efectivos con todas las capas de apoyo aplicables; al moverse o morir el portador el aura se retira de las casillas antiguas.",
  "Un aura nunca beneficia al bando rival ni persiste tras mover o morir su portador; los atributos base no cambian.",
  ["Los modificadores pueden afectar a cualquier atributo y son datos.",
   "Los apoyos de varias unidades se acumulan.",
   "Al moverse o morir la unidad, su aura se retira de las casillas antiguas.",
   "Los atributos base nunca se mutan."],
  ["REQ-008"], mand=["HU-005"], rel=["ANA-005"],
  tcs=[T("h", "u", "Dos auras de apoyo se acumulan en el combate de un aliado",
         "Dos portadores con +1 ATQ cuyo radio cubre la casilla de un atacante con ATQ base 4.",
         "Decidir Attack y leer el ATQ efectivo del evento.",
         "ATQ efectivo 6; ATQ base sigue en 4 tras el combate."),
       T("e", "u", "El aura se retira al moverse o morir su portador",
         "Mismo escenario; un portador se mueve fuera de alcance y el otro muere.",
         "Repetir el ataque tras cada cambio.",
         "ATQ efectivo 5 y después 4; ninguna casilla antigua conserva el modificador.")]),

H("HU-009", "sufrir-estados-alterados", "reglas", "H1", "Aplicar y sufrir estados alterados",
  "Jugador",
  "aplica estados alterados (parálisis, veneno) a enemigos y ve su efecto en el tiempo",
  "desgastar y controlar al rival más allá del daño directo",
  "Los estados alterados se definen en datos como composición de modificadores, efecto periódico opcional y duración, y se instancian por aplicación. Sus ticks y su fin son sucesos de la pila de activación y se replican a todos los clientes mediante eventos.",
  "Un arma envenenada aplica veneno; cada 10 UT la víctima pierde el 10 % de su VIT hasta que el estado expira a las 30 UT.",
  "StateApplied crea una instancia propia; cada tick emite StateTicked con su daño y tras él se comprueban muertes y fin de partida; al expirar, StateCleared.",
  "Los atributos modificados no bajan de 0; la duración no crece sin límite al reaplicar; una víctima no comparte instancia con otra.",
  ["Parálisis por defecto MOV −3 durante 20 UT; veneno 10 % de VIT cada 10 UT durante 30 UT.",
   "Cada aplicación crea una instancia propia.",
   "Suelo en 0 para atributos modificados.",
   "Tras cada tick con daño se comprueban muertes y fin de partida."],
  ["REQ-009"], mand=["HU-001", "HU-014"], rel=["DEC-007"],
  tcs=[T("h", "u", "El veneno hace daño periódico y expira a su duración",
         "Unidad con VIT 3 (300 PV) envenenada en UT 0 con la plantilla de veneno por defecto.",
         "Avanzar la pila hasta UT 40.",
         "Ticks en UT 10, 20 y 30 de 30 PV cada uno; StateCleared en UT 30; daño total 90."),
       T("e", "u", "Parálisis no deja MOV negativo ni comparte instancia entre víctimas",
         "Dos unidades (MOV 2 y MOV 4) paralizadas por la misma plantilla; se reaplica parálisis a la primera.",
         "Leer MOV efectivo, instancias y duración.",
         "MOV efectivo 0 (no −1) y 1; dos instancias distintas; la duración de la reaplicada no supera 20 UT.")]),

H("HU-010", "lanzar-hechizo", "reglas", "H4", "Lanzar un hechizo",
  "Jugador",
  "lanza con su unidad un hechizo definido en datos pagando PM",
  "usar daño mágico, curación y estados alterados como alternativa a las armas",
  "Los hechizos tienen coste en PM, tiempo de lanzamiento, probabilidad de fallo, efecto (daño mágico, curación, estado alterado) y efecto de fallo, todo en datos. El área de efecto se centra en el objetivo.",
  "Un mago con PM suficientes lanza una bola de fuego sobre un grupo de enemigos.",
  "Se descuentan los PM, se tira el fallo y se aplica el efecto: daño mágico max(AM_lanz − AM_obj, 1)·impacto, curación o estado, con evento SpellCast.",
  "Sin PM suficientes la intención se rechaza; si la tirada falla se aplica el efecto de fallo con SpellFailed; un hechizo nunca detiene el bucle de partida (fallo controlado con evento de error).",
  ["Los PM se descuentan al lanzar; sin PM suficientes se rechaza.",
   "Área de efecto centrada en el objetivo.",
   "Efectos y efectos de fallo definidos en datos.",
   "Ningún error de hechizo detiene la partida."],
  ["REQ-010"], mand=["HU-005", "HU-009"], rel=["DEC-007"],
  tcs=[T("h", "u", "Un hechizo de daño descuenta PM y daña el área centrada en el objetivo",
         "Mago AM 3 (300 PM) con hechizo de coste 100 PM, área cruz radio 1; dos enemigos AM 1 en el área; tirada de fallo 0.9 con probabilidad 0.1.",
         "Decidir Cast sobre la casilla central.",
         "PM 200; SpellCast con daño a los dos enemigos según la fórmula; tiradas registradas."),
       T("e", "u", "Lanzar sin PM se rechaza y un fallo aplica su efecto sin bloquear",
         "Mago con 50 PM; otro con PM suficientes y tirada de fallo 0.05 < 0.1.",
         "Decidir Cast en ambos casos y avanzar la pila.",
         "Rechazo PM_INSUFICIENTES sin cambios; en el segundo, SpellFailed con su efecto de fallo y la pila sigue avanzando.")]),

H("HU-011", "ganar-por-aniquilacion", "reglas", "H1", "Ganar la partida por aniquilación",
  "Jugador",
  "elimina todas las unidades del rival",
  "ganar la partida y que ambos jugadores lo sepan sin ambigüedad",
  "Una unidad muere cuando su daño acumulado alcanza su VIT. Tras cada suceso se comprueba la condición de victoria de la partida; la de serie es la aniquilación. Al cumplirse, el servidor emite PartidaTerminada con ganador y motivo a todos los clientes. El esquema admite nuevas condiciones de victoria por datos.",
  "La última unidad rival muere por un ataque o por un tick de veneno y la partida termina.",
  "UnidadMuerta seguido de PartidaTerminada{ganador, motivo: aniquilación} enviado a todos los clientes.",
  "Si la última muerte ocurre en un tick de estado o en un contraataque, la partida termina igual; tras PartidaTerminada se rechaza cualquier intención con código PARTIDA_TERMINADA.",
  ["Aniquilación comprobada tras cada suceso.",
   "PartidaTerminada llega a TODOS los clientes con ganador y motivo.",
   "Una condición de victoria nueva se añade por datos sin cambiar el protocolo."],
  ["REQ-011"], mand=["HU-005"], weak=["HU-009"], rel=["ANA-008"],
  tcs=[T("h", "u", "Matar la última unidad rival termina la partida por aniquilación",
         "Bando B con una sola unidad con 10 PV restantes; ataque de A con daño ≥ 10.",
         "Decidir Attack y avanzar.",
         "Eventos UnidadMuerta y PartidaTerminada{ganador: A, motivo: aniquilacion}."),
       T("e", "i", "Tras el fin de partida las intenciones se rechazan y el fin llega a ambos clientes",
         "Sala en memoria con dos clientes falsos; la última unidad de B muere por un tick de veneno.",
         "Avanzar hasta el tick; después el cliente A envía Move.",
         "Ambos clientes reciben PartidaTerminada; el Move se rechaza con PARTIDA_TERMINADA y el estado no cambia.")]),

H("HU-012", "cargar-a-por-ellos", "reglas", "H1", "Cargar con «¡A por ellos!»",
  "Jugador",
  "ordena una carga «¡A por ellos!» para intentar obtener movimiento extra",
  "arriesgar tiempo a cambio de alcanzar a un enemigo lejano",
  "La acción de carga tira en el servidor autoritativo para obtener movimiento extra con probabilidad decreciente (p_n = 0.5·p_{n−1}·0.9) hasta un máximo de 3 intentos; si falla, penaliza en UT. Probabilidades, intentos y penalización son datos.",
  "Una unidad lejos del enemigo carga; el jugador encadena intentos mientras tenga éxito.",
  "Cada intento exitoso concede movimiento extra; la tirada queda registrada en el evento.",
  "Al fallar se aplica la penalización en UT y la activación termina; un cuarto intento se rechaza; el cliente no puede aportar la tirada.",
  ["La tirada la hace el servidor y queda registrada.",
   "Máximo 3 intentos con probabilidad decreciente.",
   "Probabilidades, intentos y penalización son datos."],
  ["REQ-012"], mand=["HU-003", "HU-004"], rel=["DEC-012", "DEC-008"],
  tcs=[T("h", "u", "Una carga exitosa concede movimiento extra con tirada registrada",
         "Unidad con MOV 3; semilla tal que la primera tirada (0.2) < p1; datos por defecto.",
         "Decidir la intención de carga.",
         "Evento con la tirada 0.2 y movimiento extra concedido; casillas alcanzables recalculadas."),
       T("e", "u", "Una carga fallida penaliza en UT y no se admite un cuarto intento",
         "Semilla con tirada de fallo en el primer intento; otro caso con 3 éxitos seguidos.",
         "Decidir la carga y, en el segundo caso, un cuarto intento.",
         "Penalización en UT según datos y fin de activación; el cuarto intento se rechaza con MAX_INTENTOS.")]),

H("HU-013", "progresar-por-rango-y-clase", "reglas", "H1", "Progresar por rango según la clase de unidad",
  "Jugador",
  "recluta una unidad de rango alto y recibe sus puntos de atributo repartidos según su clase de unidad",
  "tener veteranos más fuertes cuya progresión refleje su arquetipo",
  "Las clases de unidad se definen en el catálogo de contenido con nombre, descripción y pesos de progresión. Al crear una unidad con un rango, recibe puntos extra (3/5/7/9/13/17) repartidos según los pesos de su clase con el generador con semilla del servidor; el resultado es visible antes de confirmar el ejército. Crear clases nuevas desde el editor de unidades llega en H4.",
  "Al componer su ejército el jugador elige un capitán arquero y ve sus atributos finales antes de confirmar.",
  "El servidor reparte los puntos del rango según los pesos de la clase de unidad y devuelve los atributos resultantes de forma reproducible con la semilla.",
  "Una clase cuyos pesos no suman 1 se rechaza al cargar el catálogo; el reparto nunca se hace en el cliente.",
  ["Puntos por rango y pesos por clase son datos; la suma de pesos se valida (= 1).",
   "Las 6 clases originales y la clase sanador existen como datos (mago corregido, asesino con tabla propia).",
   "El reparto se hace en el servidor y es visible antes de confirmar el ejército.",
   "Una clase nueva en datos se usa en una unidad sin desplegar código."],
  ["REQ-014", "REQ-021"], mand=["HU-003", "HU-014"], weak=["HU-016"], rel=["DEC-018", "DEC-005", "ESP-004"],
  tcs=[T("h", "u", "Un capitán arquero recibe 9 puntos repartidos según su clase",
         "Clase arquero del catálogo migrado; rango capitán (9 puntos); semilla 7.",
         "Crear la unidad con rango y repetir con la misma semilla.",
         "Suma de puntos añadidos = 9; reparto idéntico en ambas ejecuciones y coherente con los pesos."),
       T("e", "u", "Una clase de unidad con pesos que no suman 1 se rechaza al validar el catálogo",
         "Catálogo de prueba con una clase cuyos pesos suman 0.95 (como el MAGICAN original).",
         "Validar el catálogo con el esquema de contenido.",
         "Error con fichero, ruta (classes.<id>.weights) y causa; el catálogo no se carga.")]),

# ======================================================================= Contenido
H("HU-014", "cargar-catalogo-validado", "contenido", "H1", "Cargar un catálogo de contenido validado",
  "Desarrollador",
  "añade o modifica contenido (unidades, armas, estados, terrenos...) en el catálogo de contenido y lo carga",
  "ampliar el juego sin tocar código y detectar errores de datos al instante",
  "Todo el contenido se define en un catálogo de contenido versionado, validado por el esquema de contenido y con referencias cruzadas resueltas. Las definiciones solo usan primitivas parametrizables por clave. El catálogo tiene versión y hash, y la partida registra con cuál se jugó.",
  "Se añade una unidad nueva que reutiliza primitivas existentes y se arranca el servidor.",
  "El catálogo se valida, se calcula su hash y la unidad nueva está disponible sin recompilar.",
  "Un error de esquema o una referencia rota produce un mensaje con fichero, ruta y causa y el arranque se detiene de forma controlada (nunca un cierre silencioso).",
  ["Ninguna definición referencia clases de código.",
   "Errores con fichero, ruta y causa.",
   "Versión y hash del catálogo registrados en la partida.",
   "Unidad nueva con primitivas existentes sin tocar código."],
  ["REQ-020"], rel=["DEC-005", "ESP-004"],
  tcs=[T("h", "u", "Un catálogo válido carga con versión y hash estables",
         "Catálogo migrado + una unidad nueva que reutiliza espada y cruz radio 1.",
         "Cargar el catálogo dos veces y calcular el hash.",
         "Carga sin errores; mismo hash en ambas cargas; la unidad nueva está en el catálogo."),
       T("e", "u", "Una referencia rota en el catálogo produce un error con fichero, ruta y causa",
         "Copia del catálogo con un arma que referencia el alcance inexistente 'cruz-radio-9'.",
         "Cargar el catálogo.",
         "Error único con fichero, ruta (weapons.<id>.range) y causa 'referencia inexistente'; no se cierra el proceso sin mensaje.")]),

H("HU-015", "migrar-contenido-original", "contenido", "H1", "Migrar el contenido original",
  "Desarrollador",
  "ejecuta el script de migración del contenido original al nuevo catálogo de contenido",
  "conservar las 8 unidades y demás contenido del juego original con los valores correctos",
  "Un script reproducible convierte los .properties originales (8 unidades, 8 armas, 2 hechizos, 3 apoyos, 2 estados alterados, 3 alcances, 3 terrenos, 3 misiones) al formato del catálogo con los valores de la ruta data-driven, corrige Curandero y Cañón y genera un informe de diferencias.",
  "Se lanza la migración sobre PerfectDay_MinisDatabase y se carga el resultado.",
  "El catálogo resultante pasa el esquema de contenido, las unidades rotas quedan corregidas y marcadas y el informe lista las diferencias con los valores hardcodeados descartados.",
  "Si falta o está corrupto un .properties de origen, la migración falla con un mensaje que identifica el fichero y no escribe un catálogo parcial.",
  ["Script versionado y con test.",
   "Curandero y Cañón corregidos y marcados.",
   "Informe de migración con diferencias.",
   "Dos ejecuciones producen un catálogo idéntico."],
  ["REQ-025"], mand=["HU-014"], rel=["DEC-007", "ESP-004"],
  tcs=[T("h", "u", "La migración produce un catálogo válido, completo y reproducible",
         "Ficheros .properties originales de PerfectDay_MinisDatabase/src/main/data.",
         "Ejecutar la migración dos veces y validar el resultado con el esquema de contenido.",
         "Recuentos 8/8/2/3/2/3/3/3; Curandero y Cañón marcados como corregidos; ambos catálogos idénticos (mismo hash); informe de diferencias generado."),
       T("e", "u", "Un fichero de origen corrupto aborta la migración sin catálogo parcial",
         "Copia de los datos de origen con un .properties de arma truncado.",
         "Ejecutar la migración.",
         "Exit distinto de 0 con el nombre del fichero; no existe catálogo de salida.")]),

H("HU-016", "crear-unidad-en-editor", "contenido", "H4", "Crear una unidad en el editor de unidades",
  "Creador de unidades",
  "crea, edita, duplica y guarda una unidad (y armas o apoyos nuevos) en el editor de unidades",
  "jugar con sus propias unidades y compartirlas con los demás jugadores",
  "El editor de unidades genera sus formularios a partir del esquema de contenido, valida en vivo, previsualiza la ficha de unidad y los alcances sobre una rejilla, permite combinar primitivas parametrizables para crear armas y apoyos, y elige sprite e icono de la biblioteca de arte. Al guardarla válida, la unidad se publica en el catálogo compartido.",
  "Un jugador duplica el arquero original, le crea un arco largo nuevo, elige sprite y guarda.",
  "Validación en vivo sin errores, coste mínimo visible, guardado aceptado por el servidor y unidad disponible en la creación de ejército de todos sin reiniciar el servidor.",
  "Un campo inválido muestra un mensaje en su campo y bloquea el guardado; si el servidor rechaza la unidad, el editor muestra los errores devueltos por campo.",
  ["Formulario generado del esquema con mensajes por campo.",
   "Previsualización de ficha y alcances sobre rejilla 9×9.",
   "Armas y apoyos nuevos combinando primitivas.",
   "Sprite e icono de la biblioteca de arte.",
   "Unidad inválida no guardable; errores del servidor visibles."],
  ["REQ-022"], mand=["HU-014", "HU-017", "HU-018", "HU-024"], weak=["HU-036", "HU-013"],
  rel=["DEC-016", "DEC-005", "ESP-004"],
  tcs=[T("h", "e", "Un jugador crea una unidad con arma nueva y otro la ve en la creación de ejército",
         "Proveedor OAuth falso con los jugadores 'ana' y 'bruno'; catálogo migrado; arquero original como base.",
         "Ana duplica el arquero, crea un arma nueva (Manhattan 2–4), elige sprite, guarda; Bruno abre la creación de ejército.",
         "Guardado aceptado; la unidad aparece en la lista de Bruno con autor 'ana' sin reiniciar el servidor; capturas del editor y de la lista."),
       T("e", "e", "El editor bloquea una unidad inválida y muestra los errores por campo",
         "Unidad con ATQ 15 (fuera de rango 0–10) y nombre vacío.",
         "Rellenar el formulario e intentar guardar; repetir forzando el envío al servidor con la API.",
         "Botón de guardado deshabilitado con mensajes en ATQ y nombre; la API devuelve 400 con los mismos errores, mostrados por campo.")]),

H("HU-017", "publicar-unidad-validada", "contenido", "H4", "Publicar una unidad validada en el catálogo compartido",
  "Creador de unidades",
  "envía su unidad al servidor para que la valide y la publique en el catálogo compartido",
  "que solo existan unidades legales y equilibradas y que su autoría y versiones queden registradas",
  "El servidor autoritativo valida toda unidad creada o importada (esquema, referencias, límites de balance configurables, nombre con longitud máxima y filtro básico) antes de aceptarla. Cada unidad publicada muestra su autor; editar una publicada crea una versión nueva inmutable y los ejércitos guardados conservan la versión que usaban. Al empezar la partida se revalidan los ejércitos de ambos jugadores (contenido + hash).",
  "Un jugador publica una unidad y luego la edita; un ejército guardado con la versión 1 sigue usándola.",
  "POST /units valida y guarda la versión 1 con autor; una edición posterior crea la versión 2 sin alterar la 1.",
  "Una unidad que supera límites de balance, con referencias rotas o modificada a mano por un cliente se rechaza con motivo; un ejército con hash de contenido distinto se rechaza al empezar la partida.",
  ["Límites de balance configurables por datos.",
   "Revalidación de ejércitos al empezar la partida.",
   "Unidad manipulada por el cliente rechazada con motivo.",
   "Autor visible y versiones inmutables.",
   "Nombres y descripciones con longitud máxima y filtro básico."],
  ["REQ-023"], mand=["HU-014", "HU-024"], rel=["DEC-016", "DEC-003", "ESP-004"],
  tcs=[T("h", "i", "Publicar y editar una unidad crea versiones inmutables con autor",
         "API en memoria con usuario 'ana' del proveedor OAuth falso; unidad válida; ejército guardado que referencia la versión 1.",
         "POST /units, PUT de la misma unidad con un cambio de descripción y leer el ejército guardado.",
         "Versiones 1 y 2 con autor 'ana'; la versión 1 no cambia; el ejército sigue apuntando a la 1."),
       T("e", "i", "El servidor rechaza una unidad fuera de balance o manipulada",
         "Unidad con suma de atributos por encima del límite; otra con hash de contenido que no coincide al empezar la partida.",
         "POST /units con la primera; SubmitArmy con la segunda.",
         "400 con motivo LIMITE_BALANCE; ArmyRejected con motivo HASH_CONTENIDO; nada se guarda.")]),

H("HU-018", "calcular-coste-en-puntos", "contenido", "H4", "Calcular el coste en puntos con point-buy",
  "Creador de unidades",
  "ve el coste en puntos de su unidad, con el coste mínimo derivado por point-buy",
  "que ninguna unidad sea barata y poderosa a la vez y los ejércitos estén equilibrados",
  "El coste en puntos de una unidad es coste base × multiplicador del rango (1.0/1.2/1.6/1.8/2.0/2.5, en datos). Para las unidades de jugador el coste base mínimo se deriva de atributos, acciones y apoyo con una fórmula point-buy de datos, calibrada para que las 8 unidades originales queden dentro de ±15 % de su coste.",
  "En el editor de unidades el jugador sube el ATQ y ve subir el coste mínimo en vivo.",
  "El coste mostrado en el cliente coincide con el calculado en el servidor para cualquier rango.",
  "Si el creador declara un coste base inferior al mínimo, el servidor lo rechaza con el mínimo calculado.",
  ["Multiplicadores por rango en datos.",
   "Coste base mínimo por point-buy; no se puede declarar uno inferior.",
   "Cliente y servidor muestran el mismo coste.",
   "Las 8 unidades originales quedan dentro de ±15 % de su coste original."],
  ["REQ-024"], mand=["HU-014"], rel=["DEC-016", "ESP-004"],
  tcs=[T("h", "u", "El coste en puntos aplica el multiplicador de rango y el point-buy calibrado",
         "Las 8 unidades originales migradas; tabla de rangos por defecto.",
         "Calcular coste mínimo point-buy y coste final por rango de cada una.",
         "Todas dentro de ±15 % de su coste original; coste final = base × multiplicador para los 6 rangos."),
       T("e", "i", "Declarar un coste base inferior al mínimo se rechaza",
         "Unidad de jugador cuyo point-buy da 30 con coste declarado 20.",
         "POST /units.",
         "400 con motivo COSTE_INFERIOR_AL_MINIMO y el mínimo 30 en la respuesta.")]),

# ======================================================================= Mapas
H("HU-019", "definir-terreno-en-datos", "mapas", "H1", "Definir terrenos en datos",
  "Desarrollador",
  "define tipos de terreno con coste de paso, transitabilidad y etiquetas en el catálogo de contenido",
  "añadir variedad táctica de terreno sin tocar código",
  "Los terrenos se definen en datos con coste de paso, transitable y etiquetas, sin línea de visión. De serie existen hierba (1), árbol (1) y roca (3). Todo el sistema usa la rejilla lógica con x hacia la derecha e y hacia abajo.",
  "Se añade un terreno 'pantano' con coste 2 y se usa en un mapa de prueba.",
  "El núcleo de reglas usa el coste del nuevo terreno al calcular movimiento sin cambios de código.",
  "Un terreno con coste negativo o sin campo transitable se rechaza al validar el catálogo; una casilla no transitable nunca es alcanzable.",
  ["Terrenos de serie hierba (1), árbol (1), roca (3).",
   "Añadir un terreno no requiere código.",
   "Un único sistema de coordenadas documentado."],
  ["REQ-050"], mand=["HU-014"], rel=["DEC-010", "DEC-014"],
  tcs=[T("h", "u", "Un terreno nuevo en datos cambia el coste de movimiento",
         "Catálogo con terreno 'pantano' coste 2; mapa 3×1 hierba-pantano-hierba; unidad MOV 3 en (0,0).",
         "Calcular casillas alcanzables.",
         "(1,0) coste 2 y (2,0) coste 3 alcanzables; coordenadas x a la derecha e y hacia abajo."),
       T("e", "u", "Un terreno con coste inválido se rechaza y uno no transitable no es alcanzable",
         "Terreno con coste −1; otro 'agua' con transitable=false en (1,0).",
         "Validar el catálogo; calcular alcanzables con agua.",
         "Error de esquema en terrains.<id>.cost; (1,0) nunca alcanzable.")]),

H("HU-020", "jugar-en-mapas-tiled", "mapas", "H3", "Jugar en mapas Tiled",
  "Jugador",
  "elige uno de los mapas Tiled disponibles para la partida",
  "jugar en campos de batalla variados, incluido el 10×10 original",
  "Los mapas son ficheros JSON de Tiled con capas de terreno, objetos y zonas de despliegue, y admiten tamaños no cuadrados. El servidor los carga y valida; en el MVP hay al menos 3 mapas jugables.",
  "En la preparación de partida se asigna un mapa de 12×9 y ambos jugadores ven sus zonas de despliegue.",
  "El servidor carga y valida el mapa, lee sus zonas de despliegue y envía MapAssigned.",
  "Un mapa con terreno desconocido, sin zonas de despliegue o mal formado se rechaza con motivo y no se ofrece en la sala.",
  ["Carga y validación de Tiled JSON en el servidor.",
   "Al menos 3 mapas jugables, incluido el 10×10 original migrado.",
   "Zonas de despliegue leídas del mapa.",
   "Tamaños no cuadrados soportados."],
  ["REQ-051"], mand=["HU-019"], rel=["DEC-010", "DEC-020"],
  tcs=[T("h", "i", "Los 3 mapas del MVP cargan con sus zonas de despliegue",
         "Mapas Tiled del repositorio: original 10×10 migrado y dos nuevos (uno no cuadrado).",
         "Cargar y validar cada mapa en el servidor.",
         "3 mapas válidos con dimensiones correctas y 2 zonas de despliegue cada uno."),
       T("e", "i", "Un mapa Tiled inválido se rechaza con motivo",
         "Mapa con un tile de terreno inexistente y otro sin capa de zonas.",
         "Cargar ambos mapas.",
         "Dos errores con motivo TERRENO_DESCONOCIDO y SIN_ZONAS; no aparecen en la lista de mapas.")]),

# ======================================================================= Multijugador
H("HU-021", "enviar-intencion-al-servidor", "multijugador", "H2", "Enviar intenciones al servidor autoritativo",
  "Jugador",
  "envía intenciones (mover, atacar, esperar, terminar) que el servidor autoritativo valida y convierte en eventos de dominio",
  "jugar online sin que un cliente modificado pueda hacer trampas",
  "Los clientes solo envían intenciones por WebSocket con mensajes tipados y validados por esquema (versión de protocolo, matchId, seq, type, payload con IDs). El servidor valida turno, propiedad, alcance, coste y estado, procesa cada sala en serie y difunde los eventos de dominio a ambos clientes.",
  "Dos navegadores juegan una partida 1v1 con 2 unidades fijas por bando (vertical slice).",
  "Cada intención válida produce eventos de dominio que reciben los dos clientes con su número de secuencia; los mensajes duplicados se ignoran.",
  "Una intención inválida (turno ajeno, unidad rival, fuera de alcance) se rechaza con Rejected{code} sin alterar el estado. Un mensaje malformado o de versión incompatible se rechaza sin afectar a la sala.",
  ["Toda intención se valida en el servidor (turno, propiedad, alcance, coste, estado).",
   "Rechazo con código de error sin cambios de estado.",
   "Procesamiento serie y atómico por sala.",
   "Mensajes con versión, matchId y seq; solo IDs, nunca objetos serializados.",
   "Versión incompatible o mensaje malformado rechazado sin afectar a la sala."],
  ["REQ-030", "REQ-035"], mand=["HU-001", "HU-003", "HU-004", "HU-005"],
  rel=["DEC-003", "DEC-004", "ESP-002"],
  tcs=[T("h", "e", "Dos navegadores completan una partida 1v1 contra el servidor autoritativo",
         "Proveedor OAuth falso con 'ana' y 'bruno'; mapa 10×10 original; 2 unidades fijas por bando; semilla 1.",
         "Ana y Bruno se unen a la sala y alternan intenciones hasta que un bando es aniquilado.",
         "Ambos navegadores muestran el mismo estado tras cada evento y PartidaTerminada; capturas de inicio, combate y fin."),
       T("e", "i", "El servidor rechaza intenciones inválidas de un cliente falso",
         "Sala en memoria; cliente falso B envía Move fuera de su turno, Attack con una unidad de A y un mensaje duplicado (mismo seq).",
         "Enviar los tres mensajes y comparar el estado antes y después.",
         "Rejected NO_ES_TU_TURNO y NO_ES_TU_UNIDAD; el duplicado se ignora devolviendo lastSeq; estado idéntico."),
       T("e", "i", "Un mensaje malformado o de versión incompatible no afecta a la sala",
         "Cliente falso que envía v=99, otro mensaje sin payload y un JSON con un objeto serializado arbitrario.",
         "Enviar los mensajes y después una intención válida del jugador activo.",
         "Rejected VERSION y ESQUEMA para los tres; la intención válida posterior se procesa con normalidad.")]),

H("HU-022", "repetir-partida-desde-registro", "multijugador", "H2", "Repetir una partida desde su registro de eventos",
  "Jugador",
  "reproduce paso a paso una partida terminada a partir de su registro de eventos de partida",
  "revisar jugadas y auditar resultados",
  "Cada partida guarda semilla, versión y hash del catálogo, intenciones aceptadas y eventos de dominio. Reproducir las intenciones sobre el núcleo de reglas con la misma semilla da el mismo estado final. El registro es independiente de la proyección de estado. Un visor básico permite avanzar paso a paso.",
  "Al terminar una partida, el jugador abre el visor de repetición y avanza evento a evento.",
  "La repetición reproduce exactamente los eventos y el estado final de la partida original.",
  "Si la versión del catálogo del registro no está disponible o el registro está corrupto, el visor muestra un error claro y no reproduce un estado distinto.",
  ["Reproducir el registro da el mismo estado final (test de determinismo en CI).",
   "El registro no depende de la proyección de estado de red.",
   "Visor de repetición básico paso a paso."],
  ["REQ-039"], mand=["HU-003", "HU-021"], rel=["DEC-009", "ESP-002"],
  tcs=[T("h", "i", "Reproducir el registro de una partida da el mismo estado final",
         "Registro de eventos de partida de una partida completa del vertical slice (semilla, hash, intenciones).",
         "Reproducir las intenciones sobre el núcleo de reglas y comparar eventos y estado final.",
         "Eventos idénticos y estado final estructuralmente igual."),
       T("e", "i", "Un registro con catálogo desconocido o corrupto no se reproduce",
         "Registro con hash de catálogo inexistente; otro con un evento truncado.",
         "Intentar reproducir ambos.",
         "Errores CATALOGO_NO_DISPONIBLE y REGISTRO_CORRUPTO; no se produce ningún estado parcial.")]),

H("HU-023", "reconectar-a-la-partida", "multijugador", "H2", "Reconectar a una partida en curso",
  "Jugador",
  "vuelve a la partida tras perder la conexión",
  "no perder una partida por un corte de red",
  "El servidor detecta desconexiones por heartbeat, marca al jugador como desconectado (visible para el rival) y mantiene la partida durante una ventana de reconexión configurable (p. ej. 120 s). Al reconectar con matchId, token y lastSeq recibe la instantánea más reciente y los eventos posteriores.",
  "A mitad de partida se cierra el navegador de un jugador y lo vuelve a abrir antes de que expire la ventana.",
  "El jugador reconecta al punto exacto: mismo estado que el rival, y la partida continúa.",
  "Si la ventana expira, se aplica la política configurada (derrota por abandono por defecto) y ambos reciben PartidaTerminada con motivo abandono.",
  ["Heartbeat y estado 'desconectado' visible para el rival.",
   "Reconexión con instantánea + eventos posteriores dentro de la ventana.",
   "Al expirar: política configurable (derrota por abandono por defecto)."],
  ["REQ-036"], mand=["HU-021", "HU-022"], rel=["ESP-002"],
  tcs=[T("h", "e", "Un jugador reconecta a mitad de partida al estado exacto",
         "Partida del vertical slice en curso; ventana de reconexión 120 s.",
         "Cerrar el contexto de Bruno tras 3 eventos, el rival juega un evento más y Bruno reabre la sesión.",
         "Ana ve 'desconectado'; Bruno recupera el estado con los 4 eventos; capturas antes, durante y después."),
       T("e", "i", "Al expirar la ventana de reconexión se aplica derrota por abandono",
         "Sala en memoria con ventana de 2 s (configuración de test).",
         "Desconectar al cliente falso B y esperar 3 s.",
         "PartidaTerminada{ganador: A, motivo: abandono}; un intento de reconexión posterior se rechaza.")]),

H("HU-024", "iniciar-sesion-oauth", "multijugador", "H3", "Iniciar sesión con OAuth",
  "Jugador",
  "inicia sesión con Google o Discord y elige su alias visible",
  "jugar online con una identidad persistente sin crear contraseñas",
  "La identificación usa un proveedor OAuth (Google y Discord); el juego no gestiona contraseñas. La sesión usa un token con caducidad. No hay modo invitado. En el entorno de test existe un proveedor OAuth falso para los E2E de dos jugadores. Las unidades creadas quedan ligadas a la cuenta del autor.",
  "Un jugador nuevo entra con Discord, elige alias y llega al lobby.",
  "Tras el login el jugador tiene sesión válida, alias visible y acceso al lobby.",
  "Un token caducado o manipulado se rechaza y devuelve al login; el proveedor OAuth falso no existe fuera del entorno de test; sin sesión no se accede al lobby.",
  ["Login con Google y con Discord; token con caducidad; alias elegido por el jugador.",
   "Sin modo invitado.",
   "Proveedor OAuth falso solo en test.",
   "Unidades ligadas a la cuenta del autor."],
  ["REQ-038"], rel=["DEC-017"],
  tcs=[T("h", "e", "Un jugador inicia sesión con el proveedor OAuth falso y llega al lobby",
         "Entorno de test con proveedor OAuth falso; usuario 'ana' sin alias.",
         "Abrir el juego, iniciar sesión, elegir alias 'Ana' y entrar.",
         "Lobby visible con alias 'Ana'; capturas del login, del alias y del lobby."),
       T("e", "i", "Un token caducado o manipulado se rechaza y el proveedor falso no existe en producción",
         "Token con caducidad pasada; token con firma alterada; servidor arrancado con NODE_ENV=production.",
         "Llamar a la API del lobby con cada token; pedir el endpoint del proveedor falso en producción.",
         "401 en ambos tokens; 404 del proveedor falso en producción.")]),

H("HU-025", "usar-lobby-y-salas", "multijugador", "H3", "Usar el lobby y las salas",
  "Jugador",
  "ve el lobby con las salas abiertas, crea una sala pública o privada y se une a una",
  "encontrar rival de forma sencilla o jugar con un amigo concreto",
  "El lobby muestra en tiempo real las salas abiertas y los jugadores conectados. Un jugador crea una sala pública o privada (con código de invitación) y otro se une desde la lista o con el código. Un jugador no puede estar en dos partidas activas a la vez.",
  "Ana crea una sala privada y comparte el código con Bruno, que se une.",
  "La sala aparece o desaparece de la lista en tiempo real; con el código, Bruno entra en la sala privada de Ana.",
  "Un código inválido, una sala llena o intentar unirse estando ya en una partida activa se rechazan con mensaje claro.",
  ["Crear sala pública o privada; unirse por lista o por código.",
   "Lista de salas en tiempo real.",
   "Un jugador no está en dos partidas activas."],
  ["REQ-031"], mand=["HU-021", "HU-024"], rel=["ANA-008"],
  tcs=[T("h", "e", "Dos jugadores se encuentran en una sala privada por código",
         "Proveedor OAuth falso con 'ana' y 'bruno'.",
         "Ana crea una sala privada; Bruno introduce el código; un tercer navegador ve la lista pública.",
         "Bruno entra en la sala de Ana; la sala privada no aparece en la lista pública; capturas de ambos navegadores."),
       T("e", "i", "Unirse con código inválido o estando en otra partida se rechaza",
         "Cliente falso B ya en una partida activa; código 'ZZZZ' inexistente.",
         "B intenta unirse a otra sala; C intenta unirse con 'ZZZZ'.",
         "Errores YA_EN_PARTIDA y CODIGO_INVALIDO; ninguna sala cambia.")]),

H("HU-026", "preparar-partida", "multijugador", "H3", "Preparar la partida hasta empezar",
  "Jugador",
  "recorre la preparación de partida (invitación, ejércitos, mapa, despliegue, listos) pudiendo cancelar o rechazar",
  "llegar a la partida sin quedarse bloqueado si el rival abandona o tarda",
  "La preparación de partida es una máquina de estados explícita en el servidor (LOBBY → INVITADO → ACEPTADO → EJÉRCITOS → MAPA → DESPLIEGUE → LISTOS → EN_PARTIDA → TERMINADA) disparada por eventos tipados, con cancelación, rechazo y tiempo límite configurable en cada fase.",
  "Ana invita a Bruno, este acepta y ambos avanzan hasta LISTOS.",
  "Cada transición la provoca un mensaje tipado (Invite, Accept, SubmitArmy, MapAssigned, SubmitDeployment, Ready) y ambos clientes ven la fase actual.",
  "Un rechazo, una cancelación o un tiempo límite agotado devuelven a ambos jugadores al lobby; ningún jugador queda bloqueado; un mensaje fuera de fase se rechaza.",
  ["Transiciones disparadas por eventos tipados (sin reflexión).",
   "Rechazo o cancelación devuelven a ambos al lobby.",
   "Tiempo límite configurable por fase con resolución definida."],
  ["REQ-032"], mand=["HU-025"], rel=["DEC-003", "ESP-002"],
  tcs=[T("h", "i", "La preparación recorre todas las fases hasta EN_PARTIDA",
         "Dos clientes falsos con ejércitos válidos y despliegue automático; mapa 10×10.",
         "Invite, Accept, SubmitArmy×2, MapAssigned, SubmitDeployment×2, Ready×2.",
         "Secuencia de fases LOBBY…EN_PARTIDA en ese orden y MatchStarted para ambos."),
       T("e", "i", "Rechazo, cancelación y tiempo límite devuelven a ambos al lobby",
         "Tres escenarios: Decline en INVITADO; Cancel en EJÉRCITOS; tiempo límite de 2 s agotado en DESPLIEGUE.",
         "Ejecutar cada escenario y enviar después un SubmitArmy fuera de fase.",
         "Ambos jugadores en LOBBY en los tres escenarios; el SubmitArmy fuera de fase se rechaza con FASE_INCORRECTA.")]),

H("HU-027", "componer-ejercito", "multijugador", "H3", "Componer un ejército validado",
  "Jugador",
  "compone su ejército con unidades del catálogo (originales y del catálogo compartido) dentro del presupuesto de ejército",
  "llevar a la partida la combinación de unidades que prefiera dentro de unas reglas justas",
  "El jugador elige unidades y rangos y el cliente previsualiza el coste en puntos; el servidor autoritativo decide. Las reglas de composición están en datos: presupuesto de ejército (100 puntos por defecto, configurable por sala), mínimo y máximo de unidades, límite de héroes y por clase de unidad.",
  "En la fase EJÉRCITOS Ana compone un ejército de 98 puntos y lo envía.",
  "SubmitArmy válido: el servidor acepta el ejército y la preparación avanza cuando ambos son válidos.",
  "Un ejército que supera el presupuesto o incumple una regla de composición recibe ArmyRejected con la lista de errores; cerrar la ventana o manipular el cliente no salta la validación.",
  ["Presupuesto por defecto 100 puntos, configurable por sala.",
   "Reglas de composición en datos (mín./máx., héroes, por clase).",
   "El cliente previsualiza; el servidor decide."],
  ["REQ-033", "REQ-024"], mand=["HU-026", "HU-014"], weak=["HU-018", "HU-013"], rel=["ANA-008"],
  tcs=[T("h", "e", "Un jugador compone un ejército dentro del presupuesto y el servidor lo acepta",
         "Catálogo migrado; presupuesto 100; Ana en fase EJÉRCITOS.",
         "Elegir 4 unidades (98 puntos) con un capitán y confirmar.",
         "Coste mostrado 98 igual al del servidor; ejército aceptado; capturas de la composición y de la confirmación."),
       T("e", "i", "Un ejército fuera de presupuesto o de reglas se rechaza en el servidor",
         "Ejército de 104 puntos; otro con 3 héroes cuando el límite es 1; envío directo por cliente falso.",
         "SubmitArmy con cada ejército.",
         "ArmyRejected con errores PRESUPUESTO y LIMITE_HEROES; la fase sigue en EJÉRCITOS.")]),

H("HU-028", "desplegar-por-zonas", "multijugador", "H3", "Desplegar unidades por zonas",
  "Jugador",
  "coloca sus unidades en su zona de despliegue o usa el despliegue automático",
  "empezar la partida con la formación que ha planeado",
  "Antes de empezar, cada jugador coloca sus unidades en su zona de despliegue del mapa Tiled; el servidor valida que las casillas sean transitables, libres y propias. Existe despliegue automático. El rival no ve el despliegue hasta que ambos confirman.",
  "En la fase DESPLIEGUE Bruno coloca sus unidades a mano y Ana usa el despliegue automático.",
  "SubmitDeployment válido de ambos; al confirmar los dos, cada uno ve el despliegue del rival y la preparación pasa a LISTOS.",
  "Una posición fuera de la zona, ocupada o no transitable se rechaza con la casilla culpable; la proyección de estado no revela el despliegue rival antes de tiempo.",
  ["Solo casillas transitables, libres y de la zona propia.",
   "Despliegue automático disponible.",
   "El rival no ve el despliegue hasta que ambos confirman."],
  ["REQ-034"], mand=["HU-026", "HU-020"], rel=["ANA-003"],
  tcs=[T("h", "e", "Ambos jugadores despliegan y ven el despliegue rival solo al confirmar",
         "Mapa 12×9 con dos zonas; ejércitos de 4 unidades.",
         "Bruno coloca a mano, Ana usa automático; ambos confirman.",
         "Antes de confirmar ninguno ve las unidades rivales; después ambos ven las 8; capturas de los tres momentos."),
       T("e", "i", "El servidor rechaza posiciones de despliegue inválidas",
         "Colocaciones fuera de la zona, sobre roca no transitable de prueba y dos unidades en la misma casilla.",
         "SubmitDeployment con cada colocación; inspeccionar la proyección de estado del rival.",
         "Rechazos FUERA_DE_ZONA, NO_TRANSITABLE y OCUPADA con la casilla; la proyección del rival no contiene posiciones.")]),

H("HU-029", "chatear-en-lobby-y-partida", "multijugador", "H3", "Chatear en el lobby y en la partida",
  "Jugador",
  "envía mensajes de chat en el lobby y dentro de su partida",
  "comunicarse con otros jugadores sin depender de servicios de terceros",
  "El propio servidor sirve un chat de texto en el lobby y otro por partida. Los mensajes de partida solo los ven sus jugadores. Hay límite de longitud y de frecuencia.",
  "Durante la partida Ana escribe 'buena jugada' y Bruno lo lee; un tercer jugador en el lobby no lo ve.",
  "Los mensajes llegan en orden a los destinatarios correctos.",
  "Un mensaje demasiado largo o un exceso de frecuencia se rechaza con aviso al emisor sin afectar a la sala.",
  ["Mensajes de partida visibles solo para sus jugadores.",
   "Límite de longitud y de frecuencia.",
   "Sin servicios de terceros."],
  ["REQ-037"], mand=["HU-025"], rel=["ANA-007"],
  tcs=[T("h", "e", "Un mensaje de partida llega al rival y no al lobby",
         "Partida de 'ana' y 'bruno' en curso; 'carla' en el lobby.",
         "Ana envía un mensaje en el chat de partida y otro en el del lobby.",
         "Bruno ve el de partida; Carla solo ve el del lobby; capturas de los tres navegadores."),
       T("e", "i", "El chat rechaza mensajes largos y ráfagas",
         "Límites de test: 200 caracteres y 5 mensajes cada 10 s.",
         "Enviar un mensaje de 201 caracteres y 6 mensajes seguidos.",
         "Rechazos LONGITUD y FRECUENCIA al emisor; la sala sigue procesando intenciones.")]),

# ======================================================================= Un jugador e IA
H("HU-030", "simular-ia-contra-ia", "unjugador", "H1", "Simular partidas IA contra IA",
  "Desarrollador",
  "ejecuta apps/sim para que dos IA heurísticas jueguen con el catálogo migrado",
  "comprobar el núcleo de reglas, el determinismo y el balance antes de tener red ni interfaz",
  "El simulador headless enfrenta a dos IA que usan la heurística original sobre el núcleo de reglas: si hay enemigo a alcance ataca al de menor vida restante; si no, se acerca al más cercano; considera arma primaria, secundaria y hechizos. La arquitectura usa funciones de valoración ampliables.",
  "Se lanzan 100 partidas simuladas con semillas distintas sobre el mapa 10×10 original.",
  "Todas las partidas terminan con un ganador y la misma semilla reproduce el mismo registro de eventos.",
  "Si una partida supera el límite de sucesos sin terminar o la IA no encuentra acción válida, el simulador lo informa con la semilla para reproducirla, en vez de colgarse.",
  ["Reproduce como mínimo la heurística original (SimpleBrain).",
   "Considera arma primaria y secundaria y hechizos.",
   "Misma semilla → mismo registro de eventos.",
   "Funciones de valoración ampliables sin cambiar el protocolo."],
  ["REQ-041", "REQ-013"], mand=["HU-004", "HU-005", "HU-011", "HU-015"], rel=["DEC-009", "ESP-002"],
  tcs=[T("h", "u", "El simulador juega 100 partidas IA contra IA deterministas",
         "Catálogo migrado; mapa 10×10 original; semillas 1..100.",
         "Ejecutar apps/sim dos veces con las mismas semillas.",
         "100 partidas terminadas con ganador; hashes de registros idénticos entre ejecuciones."),
       T("e", "u", "La IA ataca al enemigo de menor vida y el simulador corta partidas atascadas",
         "Estado con dos enemigos a alcance (40 y 120 PV restantes); otro estado sin acciones válidas posibles; límite de 10 000 sucesos.",
         "Pedir la acción a la IA en el primero; simular el segundo.",
         "Ataca al de 40 PV; el segundo termina con informe ATASCADA y su semilla, sin colgarse.")]),

H("HU-031", "jugar-contra-la-ia", "unjugador", "H3", "Jugar una partida contra la IA",
  "Jugador",
  "inicia una partida contra la IA desde el lobby",
  "jugar cuando no hay rival humano disponible",
  "La partida contra la IA usa el mismo servidor autoritativo, protocolo y preparación de partida; la IA es un cliente más que envía intenciones con los mismos tiempos límite que un humano y nunca muta el estado directamente.",
  "Ana elige 'Jugar contra la IA', compone su ejército, despliega y juega.",
  "La IA envía intenciones válidas en su turno y la partida termina con PartidaTerminada como cualquier 1v1.",
  "Si la IA no responde dentro del tiempo límite se aplica la misma política que a un humano; una intención inválida de la IA se rechaza igual que la de cualquier cliente.",
  ["No existe ruta de código separada para un jugador.",
   "La IA no muta el estado directamente.",
   "La IA respeta los mismos tiempos límite que un humano."],
  ["REQ-040", "REQ-041"], mand=["HU-021", "HU-026", "HU-030"], rel=["DEC-003", "ESP-002"],
  tcs=[T("h", "e", "Un jugador completa una partida contra la IA",
         "Proveedor OAuth falso con 'ana'; ejército fijo de 4 unidades; mapa 10×10; semilla 3.",
         "Ana inicia partida contra la IA y juega hasta el final (con guion de intenciones).",
         "La IA actúa en sus turnos; PartidaTerminada visible; capturas de inicio, turno de la IA y fin."),
       T("e", "i", "La IA sujeta a tiempo límite y validación como cualquier cliente",
         "Sala en memoria con la IA configurada para no responder y otra IA de prueba que envía un Move inválido.",
         "Esperar el tiempo límite; enviar el Move inválido.",
         "Se aplica la política de tiempo límite; el Move se rechaza con Rejected y el estado no cambia.")]),

# ======================================================================= Interfaz
H("HU-032", "ver-pila-de-activacion", "interfaz", "H2", "Ver la pila de activación",
  "Jugador",
  "consulta los próximos sucesos de la pila de activación en pantalla",
  "planificar sabiendo quién actuará a continuación y cuándo",
  "La interfaz muestra al menos los 5 próximos sucesos de la pila de activación con icono, nombre y UT, distinguiendo activaciones, ataques preparados y ticks de estado alterado. Al pasar el ratón se resalta la unidad en el tablero.",
  "Durante la partida el jugador mira la pila y pasa el ratón sobre la tercera entrada.",
  "La pila se actualiza tras cada evento y el hover resalta la unidad correspondiente.",
  "Si la pila tiene menos de 5 sucesos se muestran los que haya; los sucesos de una unidad muerta desaparecen de la vista con el evento correspondiente.",
  ["Se actualiza tras cada evento.",
   "Distingue activaciones, ataques preparados y ticks.",
   "Hover resalta la unidad en el tablero."],
  ["REQ-061"], mand=["HU-001", "HU-033"], rel=["ANA-009"],
  tcs=[T("h", "e", "La pila visible muestra los próximos sucesos y resalta la unidad al pasar el ratón",
         "Partida del vertical slice con un ataque preparado en cola.",
         "Observar la pila, pasar el ratón por una entrada y jugar una intención.",
         "≥5 entradas con icono, nombre y UT; el ataque preparado se distingue; la unidad se resalta; la pila cambia tras el evento; capturas."),
       T("e", "e", "La pila visible retira los sucesos de una unidad muerta",
         "Partida en la que una unidad con activación y ataque preparado en cola va a morir.",
         "Ejecutar el ataque letal.",
         "Las entradas de la unidad muerta desaparecen en el mismo refresco; capturas antes y después.")]),

H("HU-033", "usar-tablero-con-resaltados", "interfaz", "H2", "Usar el tablero con resaltados",
  "Jugador",
  "selecciona una acción, ve resaltadas las casillas válidas y hace clic para enviar la intención",
  "jugar sin errores entendiendo de un vistazo qué puede hacer su unidad",
  "El cliente dibuja el campo de batalla en vista cenital y resalta la unidad activa, las casillas alcanzables, el alcance del arma seleccionada y el aura de apoyo al pasar el ratón. Los resaltados se calculan con el núcleo de reglas compartido y las animaciones de movimiento siguen la ruta del evento.",
  "El jugador elige 'Mover', ve las casillas alcanzables, hace clic en una y la unidad se anima por la ruta.",
  "Selección de acción → resaltado → clic → intención → animación del evento recibido.",
  "Un clic en una casilla no resaltada no envía intención; si el servidor rechaza una intención, se muestra el motivo sin desincronizar el tablero.",
  ["Flujo selección → resaltado → clic → intención.",
   "Resaltados idénticos a los del servidor (mismo núcleo de reglas).",
   "Animaciones siguen la ruta del evento."],
  ["REQ-060"], mand=["HU-004", "HU-005", "HU-021"], rel=["DEC-020", "ANA-009"],
  tcs=[T("h", "e", "Mover con resaltados envía la intención y anima la ruta",
         "Partida del vertical slice; unidad activa con MOV 3.",
         "Pulsar 'Mover', clic en una casilla resaltada; después pulsar 'Atacar' sobre un enemigo a alcance.",
         "Casillas resaltadas = alcanzables del núcleo de reglas; animación por la ruta del evento; resaltado del alcance del arma; capturas."),
       T("e", "e", "Un clic fuera de lo resaltado no envía intención y un rechazo se muestra",
         "Misma partida; servidor de test configurado para rechazar el siguiente Attack.",
         "Clic en una casilla no resaltada; después un Attack válido que el servidor rechaza.",
         "Ningún mensaje enviado en el primer clic (traza de red); aviso con el motivo en el segundo y tablero sin cambios.")]),

H("HU-034", "previsualizar-coste-ut", "interfaz", "H3", "Previsualizar el coste en UT",
  "Jugador",
  "ve en la barra de coste en UT lo que lleva gastado y lo que costará la acción seleccionada",
  "decidir si le compensa una acción según cuánto retrasará su próxima activación",
  "La barra de coste en UT muestra el tiempo de activación gastado, la previsualización de la acción seleccionada y el máximo de referencia, usando la fórmula del núcleo de reglas con la INI de la unidad.",
  "El jugador selecciona 'Atacar' tras haber movido y ve la previsualización antes de confirmar.",
  "La previsualización coincide con el coste que aplica el servidor al confirmar.",
  "Si no hay acción seleccionada la barra solo muestra lo gastado; si la acción no es posible la previsualización no se muestra.",
  ["La previsualización usa la fórmula del núcleo de reglas con la INI de la unidad.",
   "Coincide con el coste aplicado por el servidor."],
  ["REQ-062"], mand=["HU-002", "HU-033"], rel=["ANA-009"],
  tcs=[T("h", "e", "La barra de coste en UT previsualiza el coste que luego aplica el servidor",
         "Unidad con INI 3 que ya ha movido (7 UT) y selecciona combatir (base 12).",
         "Seleccionar 'Atacar', leer la barra y confirmar el ataque.",
         "Barra con 7 gastadas + previsualización según fórmula; el evento ActivationEnded coincide; capturas."),
       T("e", "e", "Sin acción seleccionada o con acción imposible no hay previsualización",
         "Unidad sin enemigos a alcance.",
         "Abrir la barra sin acción y con 'Atacar' seleccionado.",
         "Solo se muestra lo gastado; sin previsualización de ataque; capturas.")]),

H("HU-035", "consultar-ficha-de-unidad", "interfaz", "H3", "Consultar la ficha de unidad",
  "Jugador",
  "abre la ficha de unidad de la unidad activa o de cualquier unidad señalada",
  "conocer atributos, estado y acciones antes de decidir",
  "La ficha de unidad muestra atributos efectivos (con modificadores de apoyos y estados alterados) y base, daño/VIT como enteros, PM, estados activos con duración restante, acciones y apoyo.",
  "El jugador señala una unidad rival envenenada.",
  "La ficha muestra el veneno con su duración restante y el daño como entero (121, no 1,21).",
  "Si la unidad muere mientras la ficha está abierta, la ficha lo indica y no muestra datos obsoletos.",
  ["Atributos efectivos y base.",
   "Estados activos con duración restante.",
   "Daño y VIT enteros (DEC-018)."],
  ["REQ-063"], mand=["HU-033"], weak=["HU-009", "HU-008"], rel=["DEC-018", "ANA-009"],
  tcs=[T("h", "e", "La ficha muestra atributos efectivos, base y estados con duración",
         "Unidad con +1 ATQ de apoyo y veneno con 20 UT restantes; daño acumulado 121.",
         "Señalar la unidad.",
         "ATQ efectivo y base distintos; veneno con 20 UT; daño '121'; captura de la ficha."),
       T("e", "e", "La ficha refleja la muerte de la unidad mostrada",
         "Ficha abierta de una unidad que muere por un ataque del rival.",
         "Recibir el evento UnidadMuerta.",
         "La ficha indica 'muerta' y no muestra atributos obsoletos; capturas antes y después.")]),

H("HU-036", "aprobar-y-usar-arte-pixel-art", "interfaz", "H3", "Aprobar y usar el arte pixel art",
  "Miki",
  "aprueba la hoja de estilo y el juego usa la biblioteca de arte pixel art generada con IA",
  "que el juego tenga identidad visual propia y sin riesgos de licencia desde la iteración 1",
  "El arte pixel art (tiles de terreno con auto-tiling, sprites por clase de unidad en dos colores de bando, iconos de acciones, estados alterados y apoyos, piezas de interfaz) se genera con IA y se cura con una hoja de estilo que Miki aprueba antes de producir en serie. Se gestiona en una biblioteca de arte versionada con manifiesto.",
  "Miki aprueba la hoja de estilo; se produce el arte y el cliente lo muestra en el tablero en vista cenital.",
  "Todos los ids del catálogo que requieren arte tienen entrada en el manifiesto y el cliente los dibuja.",
  "Un asset referenciado y ausente se detecta en la validación del manifiesto (no en tiempo de juego); no se admite ningún sprite del juego original ni de licencia dudosa.",
  ["Hoja de estilo aprobada por Miki antes de producir en serie.",
   "Cobertura mínima: 3 terrenos con transiciones, 1 sprite por clase en dos bandos, iconos de todas las acciones, estados y apoyos.",
   "Biblioteca versionada con manifiesto (id, ruta, uso).",
   "Sin assets de terceros dudosos ni del original."],
  ["REQ-065"], weak=["HU-033", "HU-016"], rel=["DEC-019", "DEC-020", "DEC-011"],
  tcs=[T("h", "e", "El tablero muestra tiles y sprites de la biblioteca de arte",
         "Biblioteca de arte con manifiesto aprobado; partida del vertical slice con dos clases por bando.",
         "Cargar la partida y capturar el tablero.",
         "Transiciones de terreno visibles; sprites por clase en colores de bando; iconos en la barra de acciones; captura."),
       T("e", "u", "La validación del manifiesto detecta arte ausente o sin origen permitido",
         "Manifiesto con un icono de estado inexistente en disco y un asset sin campo de origen.",
         "Ejecutar el validador del manifiesto contra el catálogo.",
         "Errores ARTE_AUSENTE y ORIGEN_NO_DECLARADO con id y ruta.")]),

H("HU-037", "leer-registro-de-combate", "interfaz", "H3", "Leer el registro de combate",
  "Jugador",
  "consulta el resultado de cada combate en un registro desplazable y notificaciones breves",
  "entender qué ha pasado sin que la partida se detenga",
  "Los resultados de combate se muestran en un registro de combate desplazable y en notificaciones breves, sin diálogos modales: atacante, objetivo, tiradas, impacto, daño, crítico/roce y contraataque.",
  "Bruno ataca a Ana; Ana ve la notificación y el detalle en el registro de combate mientras sigue su turno.",
  "Cada AtaqueResuelto genera una entrada completa en el registro de combate de ambos jugadores.",
  "La partida nunca espera a que un jugador cierre un diálogo; si llegan varios combates seguidos, todos quedan en el registro en orden.",
  ["Cada entrada muestra atacante, objetivo, tiradas, impacto, daño, crítico/roce y contraataque.",
   "Ningún diálogo modal detiene la partida."],
  ["REQ-064"], mand=["HU-005", "HU-033"], weak=["HU-006"], rel=["DEC-018", "ANA-009"],
  tcs=[T("h", "e", "Un combate aparece completo en el registro de combate de ambos jugadores",
         "Partida con un ataque que provoca crítico y contraataque (semilla fijada).",
         "Ejecutar el ataque y abrir el registro.",
         "Entrada con tiradas, impacto, daño entero, 'crítico' y contraataque en ambos navegadores; capturas."),
       T("e", "e", "Varios combates seguidos no bloquean la partida",
         "Ataque preparado que vence justo tras otro ataque.",
         "Ejecutar ambos sin interactuar con la interfaz.",
         "Ningún modal; dos entradas en orden; la siguiente activación empieza sin intervención; capturas.")]),

# ======================================================================= Plataforma
H("HU-038", "jugar-desde-el-navegador", "plataforma", "H5", "Jugar desde el navegador sin instalar nada",
  "Jugador",
  "abre el juego en un navegador de escritorio actual y juega sin instalar nada",
  "empezar a jugar al instante desde cualquier ordenador",
  "El juego funciona en Chrome, Firefox y Safari actuales a partir de 1280×720; dos jugadores en navegadores distintos completan una partida.",
  "Ana juega desde Firefox y Bruno desde Chrome a 1280×720.",
  "La partida se completa en ambos navegadores sin errores de consola y con la interfaz completa visible.",
  "Por debajo de 1280×720 se muestra un aviso de resolución mínima en lugar de una interfaz rota.",
  ["Chrome, Firefox y Safari actuales.",
   "Interfaz usable desde 1280×720.",
   "Dos navegadores distintos completan una partida."],
  ["REQ-070"], mand=["HU-021", "HU-024", "HU-033"], rel=["DEC-002"],
  tcs=[T("h", "e", "Dos navegadores distintos completan una partida a 1280×720",
         "Playwright con proyectos chromium y firefox (webkit como Safari) a 1280×720; proveedor OAuth falso.",
         "Ana (firefox) y Bruno (chromium) juegan la partida guionizada del vertical slice.",
         "Partida terminada en ambos; 0 errores de consola; capturas de cada navegador."),
       T("e", "e", "Por debajo de la resolución mínima se avisa en vez de romper la interfaz",
         "Ventana de 1024×600.",
         "Abrir el juego.",
         "Aviso de resolución mínima visible; captura.")]),

H("HU-039", "protegerse-de-entradas-maliciosas", "plataforma", "H5", "Protegerse de entradas maliciosas",
  "Jugador",
  "juega sabiendo que el servidor valida toda entrada externa y protege sus credenciales",
  "no sufrir trampas, caídas ni robos de cuenta provocados por otros jugadores",
  "Toda entrada externa (mensajes, unidades, mapas) se valida por esquema; no se deserializan objetos arbitrarios; hay límites de tamaño y frecuencia de mensajes; no hay contraseñas propias (OAuth), los tokens caducan y los secretos OAuth están fuera del repositorio.",
  "Un cliente malicioso inunda la sala y envía cargas sobredimensionadas.",
  "Los mensajes legítimos se procesan con normalidad mientras los abusivos se rechazan.",
  "Mensajes por encima del límite de tamaño o frecuencia se rechazan (y el cliente se desconecta si persiste); ningún secreto aparece en el repositorio.",
  ["Sin deserialización de clases arbitrarias.",
   "Límites de tamaño y frecuencia de mensajes.",
   "Tokens con caducidad; secretos OAuth fuera del repositorio."],
  ["REQ-071"], mand=["HU-021", "HU-024", "HU-017"], rel=["DEC-004", "DEC-017"],
  tcs=[T("h", "i", "Los mensajes legítimos se procesan bajo los límites configurados",
         "Sala en memoria con límites de test (64 KB, 20 mensajes/s); dos clientes falsos que juegan a ritmo normal.",
         "Jugar una partida guionizada.",
         "0 rechazos por límites; partida completa."),
       T("e", "i", "Mensajes sobredimensionados, ráfagas y secretos en el repositorio se detectan",
         "Cliente falso que envía un mensaje de 1 MB y 200 mensajes en 1 s; escaneo de secretos sobre el árbol del repositorio.",
         "Enviar los mensajes; ejecutar el escáner de secretos.",
         "Rechazos TAMAÑO y FRECUENCIA y desconexión del abusador; la otra sesión sigue; el escáner no encuentra secretos.")]),

H("HU-040", "construir-probar-y-desplegar", "plataforma", "H5", "Construir, probar y desplegar de forma reproducible",
  "Desarrollador",
  "instala, construye, prueba y despliega el juego con comandos únicos y obtiene el informe de tests con evidencias",
  "retomar el proyecto en cualquier momento y saber con evidencias qué funciona",
  "El monorepo tiene un build reproducible con dependencias fijadas, UTF-8 y CI que ejecuta lint, tests y build en cada push. Cada historia de usuario tiene casos de test de camino feliz y de error con evidencias en tests/evidence y un informe HTML. El servidor, el cliente estático y la base de datos se despliegan con Docker Compose con healthcheck en un host pequeño.",
  "En una máquina limpia se clona el repositorio, se instala con un comando, se ejecutan los tests y se levanta el despliegue con docker compose up.",
  "Instalación y build sin rutas absolutas; CI en verde; informe tests/results/report.html con evidencias por caso; healthcheck del servidor en verde.",
  "Un test fallido marca el caso como FAIL en el informe sin abortar el resto; si el servidor no arranca, el healthcheck falla y docker compose lo marca unhealthy.",
  ["Un comando instala y arranca el entorno de desarrollo completo.",
   "CI ejecuta lint, tests y build en cada push.",
   "Cada HU tiene TC de camino feliz y de error con evidencias e informe HTML.",
   "docker compose up levanta servidor, cliente y base de datos con healthcheck verificable."],
  ["REQ-072", "REQ-073", "REQ-074"], rel=["DEC-002", "DEC-021", "ESP-001"],
  tcs=[T("h", "i", "Instalación limpia, tests y build reproducibles",
         "Clon limpio del repositorio en un directorio temporal con la versión de Node fijada.",
         "Instalar con el comando único, ejecutar lint, tests y build dos veces.",
         "Exit 0 en todo; artefactos de build idénticos; informe HTML con evidencias generado."),
       T("h", "e", "docker compose levanta el juego con healthcheck en verde",
         "docker-compose del repositorio con configuración de test.",
         "docker compose up -d, esperar al healthcheck y abrir el cliente.",
         "Servicios healthy; el cliente carga la pantalla de login; captura."),
       T("e", "i", "Un test fallido y un servidor que no arranca se detectan",
         "Caso de test forzado a fallar; servidor arrancado con una variable obligatoria ausente.",
         "Ejecutar el lanzador de tests y docker compose up.",
         "El informe marca FAIL ese caso y ejecuta el resto; el servicio queda unhealthy con log del motivo.")]),
# ======================================================================= La Senda (hito S, ESP-008 §13)
# Sin casos generados: sus casos (TC-440..TC-579) los escriben a mano los carriles de ESP-009 §7.
H('HU-041', 'empezar-una-senda', "unjugador", "S", 'Empezar una senda',
  'Jugador',
  'elige una compañía y comienza una senda nueva, con semilla propia o sorteada',
  'jugar una partida larga distinta cada vez y poder repetir una concreta',
  'Desde el inicio el jugador entra en La Senda, ve las compañías disponibles con sus unidades y provisiones, elige una y aparece el mapa del primer acto.',
  'Ana pulsa «La Senda», elige «La Guardia» y ve el mapa del primer acto.',
  'Se crea la senda con su semilla, se guarda y se muestra el mapa en el día 1 a las 06:00.',
  'Una semilla no válida se rechaza con aviso y se propone una sorteada; si hay una senda guardada se pide confirmar antes de sustituirla.',
  ['La semilla se muestra y se puede copiar.', 'Dos sendas con la misma semilla y compañía generan el mismo mapa.', 'Empezar una senda nueva con otra guardada pide confirmación.'],
  ["REQ-075"], mand=['HU-031'], weak=['HU-027'], rel=["ESP-008", "ESP-009"]),
H('HU-042', 'recorrer-el-mapa-de-la-senda', "unjugador", "S", 'Recorrer el mapa de la senda',
  'Jugador',
  'elige la siguiente parada entre las conectadas con la actual',
  'planificar la ruta según el estado de su compañía, el tramo y la luz de llegada',
  'El mapa del acto muestra todas las paradas, su tipo y los caminos. Solo se pueden elegir las paradas conectadas con la última visitada.',
  'Ana ve que el camino de arriba pasa por una élite y el de abajo por un mercado.',
  'Al elegir una parada válida se abre su pantalla (batalla, campamento, mercado o encrucijada) y la parada queda marcada como visitada.',
  'Una parada no conectada no se puede elegir y explica por qué.',
  ['Se ven el tipo de cada parada, los caminos de todo el acto y los tramos de cada marcha.', 'Cada parada conectada muestra el tramo y la luz con los que se llegaría.', 'Solo son elegibles las paradas conectadas.', 'El mapa cumple las reglas del generador (§5.2 de ESP-008).'],
  ["REQ-075"], mand=['HU-041'], weak=[], rel=["ESP-008", "ESP-009"]),
H('HU-043', "combatir-con-la-compania", "unjugador", "S", "Combatir con la compañía",
  "Jugador",
  "despliega tantas unidades como plazas de despliegue tiene y libra la batalla de la parada",
  "que cada batalla cuente para la siguiente",
  "La batalla usa el núcleo de reglas sin cambios. Las unidades entran con sus atributos, heridas y ajustes de luz; al ganar se aplican muertes (o caídas y cicatrices sin muerte permanente), experiencia a quien participó, tramos gastados y provisiones; al perder termina la senda.",
  "Ana juega con muerte permanente, despliega 3 unidades en sus 3 plazas, gana en 38 UT y pierde a su lancero.",
  "El lancero muere y deja la compañía, las que participaron ganan experiencia, el reloj avanza 3 tramos y se ofrece el botín.",
  "Si la compañía pierde, se muestra el fin de la senda con su crónica. Si se cierra el navegador a mitad de batalla, al volver se retoma en el mismo punto. Sin muerte permanente, el lancero vuelve con el 25 % de sus PV y, si entró malherido, con una cicatriz.",
  ["Los PV iniciales de cada unidad son los que tenía al acabar la batalla anterior.", "No se pueden desplegar más unidades que plazas de despliegue.", "Con muerte permanente, la unidad que cae deja la compañía.", "Sin muerte permanente, una unidad que cae habiendo empezado malherida recibe una cicatriz, y con 2 cicatrices muere.", "Una batalla de 38 UT con reloj.utPorTramo 10 gasta 3 tramos."],
  ["REQ-075"], mand=["HU-042", "HU-031"], weak=["HU-028"], rel=["ESP-008", "ESP-009", "ESP-010"]),
H('HU-044', "hacer-crecer-la-compania", "unjugador", "S", "Hacer crecer la compañía",
  "Jugador",
  "elige botín, asciende unidades, recluta, compra plazas de despliegue, reliquias y enseñanzas, y acepta o rechaza pactos",
  "construir una compañía propia a lo largo de la senda",
  "Tras cada batalla se elige 1 de 3 botines. Al alcanzar la experiencia de un rango, el jugador reparte los puntos eligiendo entre 2 atributos por punto. En el mercado gasta provisiones en reclutas, plazas, reliquias, enseñanzas y curas.",
  "Ana asciende a su soldado a rango 2 y le enseña el apoyo «Muro de escudos».",
  "Los cambios se aplican a la unidad y se ven en su ficha y en la batalla siguiente.",
  "No se puede comprar sin provisiones suficientes, reclutar con la compañía llena ni enseñar una quinta acción; cada caso explica el motivo.",
  ["Cada punto de ascenso ofrece 2 atributos distintos según la clase de unidad.", "La pantalla de ascenso muestra la unidad completa y cómo cambia cada arma, hechizo y apoyo con el atributo que se elija.", "Una enseñanza se usa en la batalla siguiente.", "El precio de reclutar es el coste en puntos de la unidad.", "La interfaz dice «experiencia», no «galones»."],
  ["REQ-075"], mand=["HU-043"], weak=["HU-018"], rel=["ESP-008", "ESP-009", "ESP-010"]),
H('HU-045', "administrar-el-reloj-de-la-senda", "unjugador", "S", "Administrar el reloj de la senda",
  "Jugador",
  "consulta el día, la franja y el tramo y decide cuándo marchar, cuándo descansar y con qué luz llegar a cada batalla",
  "que el tiempo sea un recurso también entre batallas y que la senda dure varios días con sus noches",
  "La cabecera muestra el día, las franjas, los tramos de la franja actual y los que quedan hasta el plazo. Marchar, combatir y descansar gastan tramos. Descansar cuesta provisiones. Pasado el plazo los rivales llevan refuerzos; más de 40 tramos sin acampar ponen a la compañía en vigilia.",
  "Ana llega en el tercer tramo del ocaso del día 1 ante una élite con su compañía diurna y decide acampar hasta el alba pagando 9 provisiones.",
  "Cada opción muestra antes de elegirla su coste en provisiones, los tramos que gasta, la franja en la que termina y su riesgo; al elegirla el reloj avanza exactamente eso.",
  "Sin provisiones suficientes se puede descansar pero no cura, y se avisa. Acampar menos de 10 tramos cuenta como un alto y se avisa antes.",
  ["El reloj avanza un número entero de tramos en cada acción.", "Acampar termina la vigilia; un alto no.", "Pasado el plazo, la pantalla previa a la batalla muestra los refuerzos rivales.", "La vela de la vigilia muestra los tramos sin acampar."],
  ["REQ-075"], mand=["HU-042", "HU-049"], weak=["HU-048"], rel=["ESP-008", "ESP-009", "ESP-010"]),
H('HU-046', 'terminar-puntuar-y-continuar-una-senda', "unjugador", "S", 'Terminar, puntuar y continuar una senda',
  'Jugador',
  'termina una senda, ve su crónica y puntuación, y puede retomarla si la dejó a medias',
  'cerrar cada partida con un resultado que compartir y motivos para otra',
  'La senda termina al vencer al jefe final o al perder una batalla. Entonces se muestra la crónica con la puntuación, el modo (con o sin muerte permanente), los desbloqueos y un texto para compartir. Una senda sin terminar se guarda sola y se continúa desde el inicio de La Senda.',
  'Ana cierra el navegador en el mercado del segundo acto y vuelve al día siguiente.',
  '«Continuar» la devuelve al mercado con la misma compañía, día, tramo y provisiones.',
  'Una senda guardada con un formato antiguo o dañado no se carga: se avisa y se ofrece empezar otra, sin romper la pantalla.',
  ['Perder una batalla termina la senda.', 'El fin de la senda y la crónica muestran si se jugó con muerte permanente.', 'La puntuación sigue la tabla de §10.1 de ESP-008.', 'Un día perfecto exige 2 batallas ganadas y ninguna caída entre un alba y la siguiente.', 'La senda perfecta exige victoria final antes del plazo, cero muertes, cero cicatrices y todos los días perfectos.', 'Los desbloqueos no dan ventaja de fuerza a la siguiente senda.'],
  ["REQ-075"], mand=['HU-043'], weak=['HU-022'], rel=["ESP-008", "ESP-009"]),
H('HU-047', 'jugar-con-la-luz', "unjugador", "S", 'Jugar con la luz',
  'Jugador',
  'elige con qué luz libra cada batalla sabiendo cómo afecta a sus unidades y al rival',
  'que el ciclo de día y noche cambie la táctica y la construcción de la compañía',
  'Cada batalla se libra con la luz del minuto en que empieza: día, crepúsculo o noche. Cada unidad tiene una afinidad de luz que sube o baja un atributo. Hay enseñanzas y reliquias cuyo efecto depende de la luz.',
  'Ana ve en el mapa que por el camino corto llega a la batalla a las 19:40 (crepúsculo) y por el largo a las 20:10 (noche), con su asesino en su luz.',
  'El mapa muestra la hora y la luz de llegada a cada parada conectada; la pantalla previa a la batalla lista el efecto de la luz en cada unidad propia y rival, y la batalla aplica exactamente esos ajustes.',
  'Si una unidad queda penalizada por la luz, la pantalla previa lo avisa antes de desplegarla; ningún ajuste deja un atributo por debajo de 1.',
  ['La luz de la batalla es la de su minuto de inicio y no cambia durante la batalla.', 'Las afinidades se aplican igual a la compañía y al rival.', 'Las batallas que empiezan de noche sortean a los rivales con peso doble para unidades nocturnas.', 'Una enseñanza de luz usa en cada batalla los números de la luz de esa batalla.'],
  ["REQ-075"], mand=['HU-045'], weak=['HU-044'], rel=["ESP-008", "ESP-009"]),
H('HU-048', 'afrontar-penalizaciones', "unjugador", "S", 'Afrontar penalizaciones',
  'Jugador',
  'recibe aflicciones, maldiciones y malos encuentros, y decide cómo evitarlos, sobrellevarlos o quitarlos',
  'que el riesgo tenga consecuencias que se puedan gestionar y no decida la senda por pura mala suerte',
  'Marchar de noche y acampar al raso pueden provocar un mal encuentro, que deja elegir entre dos males. Una aflicción penaliza a una unidad durante unas batallas; una maldición penaliza a toda la compañía hasta que se quita.',
  'Ana marcha de noche, le sale «Fiebres del pantano» y prefiere pagar 6 provisiones antes que dejar con fiebre a una unidad.',
  'El riesgo se muestra en porcentaje antes de marchar o acampar; el mal encuentro ofrece dos opciones con su efecto; la penalización aparece en la ficha de la unidad o en la lista de reliquias, con lo que le queda y cómo quitarla.',
  'Si una opción no se puede pagar aparece desactivada con su motivo y siempre queda al menos una opción elegible.',
  ['Marchar de noche tiene un 20 % de mal encuentro y acampar al raso un 25 %.', 'No hay más de 2 malos encuentros no elegidos por acto.', 'Una aflicción se pasa tras las batallas ganadas que indica y se puede quitar por 8 provisiones.', 'Una maldición dura hasta quitarla: 20 provisiones, vencer a un jefe o «La ermita».', 'Ninguna penalización mata, deja cicatriz ni baja un atributo de 1.'],
  ["REQ-075"], mand=['HU-045'], weak=['HU-044'], rel=["ESP-008", "ESP-009"]),
# ======================================================================= La Senda v2 (hito S2, ESP-010 §7.3 y ESP-011 §8.2)
# Sin casos generados: sus casos (TC-580..TC-829) los escriben a mano los carriles de ESP-012 §6.5.
H('HU-049', "planificar-el-dia-por-tramos", "unjugador", "S2", "Planificar el día por tramos",
  "Jugador",
  "consulta las franjas del día y los tramos de la franja actual y elige marchas, batallas y descansos sabiendo cuántos tramos gasta cada uno y con qué luz llegará",
  "entender el paso del tiempo de un vistazo y poder elegir la luz de cada batalla",
  "La cabecera muestra el día, sus cuatro franjas (alba, día, ocaso y noche) con la actual destacada y los diez tramos de la franja actual, la bandera del plazo y la vela de la vigilia. Cada camino y cada descanso muestran los tramos que gastan y la franja en la que terminan. En batalla, un medidor enseña cómo las UT llenan el tramo en curso. No aparecen horas ni minutos en ninguna pantalla.",
  "Ana está en el octavo tramo del ocaso con una compañía nocturna y quiere llegar a la siguiente batalla de noche.",
  "Ana ve que el camino corto gasta 2 tramos y la dejaría en el último tramo del ocaso, y que el largo gasta 4 y llega en el segundo tramo de la noche; elige el largo y llega con la luz que marcaba el mapa antes de salir.",
  "Si una batalla se alarga, el medidor del tramo lo enseña mientras ocurre y la pantalla posterior dice las UT, los tramos gastados y la franja resultante. Si la marcha empieza de noche, se avisa del riesgo de mal encuentro y se pide confirmar. Una senda guardada con el reloj antiguo no se abre: se borra y se avisa.",
  ["Ninguna pantalla de la senda muestra horas ni minutos.", "Cada camino muestra sus tramos y cada parada alcanzable la luz de llegada.", "La luz de llegada que anuncia el mapa coincide con la de la batalla.", "El medidor de la batalla indica las UT acumuladas del tramo y los tramos gastados.", "La cabecera muestra los tramos que quedan hasta el plazo y los que lleva sin acampar."],
  ["REQ-076"], mand=["HU-042"], weak=["HU-047"], rel=["ESP-010", "ESP-012"]),
H('HU-050', "ganar-experiencia-participando", "unjugador", "S2", "Ganar experiencia participando",
  "Jugador",
  "gana una batalla y ve qué unidades reciben experiencia por haber participado",
  "que la experiencia premie a quien combate y que ascender sea un logro",
  "Al ganar una batalla, cada unidad desplegada que ha atacado, lanzado un hechizo o recibido un ataque gana experiencia; la más valiosa gana un extra. Las que no participaron y las de la reserva no ganan nada. Al alcanzar el umbral de su rango, la unidad asciende.",
  "Ana despliega soldado, lancero y curandero. El curandero no llega a actuar ni recibe golpes.",
  "El soldado (el más valioso) recibe 15 de experiencia y el lancero 10; el curandero recibe 0 con la nota «no llegó a combatir». En la tercera batalla el soldado alcanza 40 y asciende a rango 2.",
  "Si ninguna unidad alcanza un umbral no hay pantalla de ascenso. El botín «Experiencia» no deja elegir una unidad que no participó y explica por qué. Una unidad con Desánimo no gana experiencia y lo indica.",
  ["Una unidad desplegada sin atacar, lanzar hechizo ni ser atacada recibe 0.", "Una unidad de la reserva recibe 0.", "Una unidad que cae habiendo participado recibe su experiencia.", "La barra de experiencia muestra el valor actual y el umbral del siguiente rango.", "La palabra «galón» no aparece en la interfaz."],
  ["REQ-077"], mand=["HU-043"], weak=["HU-044"], rel=["ESP-010", "ESP-012"]),
H('HU-051', "comprar-una-plaza-de-despliegue", "unjugador", "S2", "Comprar una plaza de despliegue",
  "Jugador",
  "compra una plaza de despliegue en un mercado o en un campamento y la ocupa con una unidad de su reserva",
  "decidir entre potenciar las unidades que tiene o llevar una más al combate",
  "La compañía empieza con 3 plazas. El mercado y el campamento ofrecen siempre la siguiente plaza a su precio, junto a las mejoras de unidad. Una plaza comprada vale para toda la senda.",
  "Ana llega al mercado del segundo acto con 95 provisiones, 3 plazas y 4 unidades.",
  "Ana compra la cuarta plaza por 80; el contador pasa a 4 plazas y en la batalla siguiente puede desplegar a sus 4 unidades.",
  "Sin provisiones suficientes la compra se rechaza y muestra cuánto falta. Con 6 plazas no se ofrece ninguna más. Intentar desplegar más unidades que plazas se impide y explica el motivo.",
  ["El precio de la siguiente plaza se ve siempre en mercado y campamento.", "Tras la compra, el máximo de despliegue de la siguiente batalla sube en 1.", "La plaza se conserva al guardar y continuar.", "La plaza se conserva si muere la unidad que la ocupaba.", "La pantalla de despliegue muestra plazas ocupadas y totales."],
  ["REQ-080"], mand=["HU-044"], weak=["HU-043"], rel=["ESP-010", "ESP-012"]),
H('HU-052', "afrontar-un-encuentro-desequilibrado", "unjugador", "S2", "Afrontar un encuentro desequilibrado",
  "Jugador",
  "consulta la plantilla del rival, sus unidades y sus asaltos antes de entrar, y libra una batalla en la que el rival le supera en número o en posición",
  "que cada batalla sea un problema distinto que se prepara, no un trámite",
  "La pantalla previa muestra el nombre de la plantilla, las unidades rivales con su ficha, sus armas y apoyos, dónde despliegan, cuántos asaltos hay y la luz. Entre asaltos el jugador puede relevar unidades desde la reserva.",
  "Ana se enfrenta a una «Retaguardia»: una patrulla de 4 y, después, una horda de 6.",
  "Ana vence el primer asalto con una caída, releva a la caída con una unidad de la reserva, vence el segundo y recibe experiencia, provisiones y botín una sola vez.",
  "Si pierde cualquier asalto, la senda termina. Si no tiene unidades en pie para un asalto, cuenta como derrota. Si cierra el navegador entre asaltos, al volver continúa en el mismo asalto.",
  ["Antes de entrar se ven el número de unidades rivales y el de asaltos.", "Se puede abrir la ficha de cada unidad rival, con sus armas y su apoyo.", "Los PV y las caídas de ambos bandos se arrastran entre asaltos.", "Las unidades caídas no se pueden volver a desplegar en la misma parada.", "El botín se ofrece una vez, al terminar el último asalto."],
  ["REQ-078", "REQ-079"], mand=["HU-043"], weak=["HU-047", "HU-051"], rel=["ESP-010", "ESP-012"]),
H('HU-053', "jugar-con-muerte-permanente", "unjugador", "S2", "Jugar con muerte permanente",
  "Jugador",
  "empieza una senda con la muerte permanente activada (o la desactiva) y afronta cada batalla sabiendo que la unidad que cae no vuelve",
  "que cada despliegue sea una decisión con peso y que perder a una unidad cuente",
  "Al elegir compañía, el jugador ve el selector «Muerte permanente», activado. Con él, la unidad que cae en una batalla ganada muere: sale de la compañía y queda en la crónica con su epitafio; su plaza de despliegue se conserva y la ocupa otra unidad. Sin él, las unidades caen y vuelven con heridas y cicatrices. Perder una batalla termina la senda en los dos modos.",
  "Ana juega con muerte permanente, tiene 3 plazas y 4 unidades, y pierde a su lancero al ganar una batalla contra una horda.",
  "Tras la batalla se muestra «Fermín ha muerto» con su epitafio; la compañía pasa a 3 unidades, las 3 plazas siguen ahí y en la siguiente batalla Ana despliega a la unidad que tenía en la reserva. En el campamento recluta un relevo.",
  "Si Ana pierde la batalla, la senda termina con su crónica. Si tiene menos unidades vivas que plazas, la pantalla de despliegue enseña las plazas vacías y deja empezar. Sin muerte permanente, el lancero habría vuelto con el 25 % de sus PV. El modo no se puede cambiar con la senda empezada.",
  ["El selector de muerte permanente está en el inicio de la senda y viene activado.", "Con muerte permanente, la unidad que cae en una batalla ganada deja la compañía.", "La plaza de la unidad muerta se conserva.", "El modo se ve en la cabecera, antes de cada batalla, en el fin, en la crónica y en el texto para compartir.", "Perder una batalla termina la senda en los dos modos."],
  ["REQ-081"], mand=["HU-041", "HU-043"], weak=["HU-046", "HU-051"], rel=["ESP-010", "ESP-012"]),
H('HU-060', "leer-la-linea-de-tiempo-del-combate", "unjugador", "S2", "Leer la línea de tiempo del combate",
  "Jugador",
  "Consulta encima del tablero quién actúa, en qué orden y cuándo impacta cada ataque preparado",
  "Decidir su activación sabiendo qué pasará antes y después",
  "Durante una batalla el jugador ve una línea de tiempo horizontal encima del tablero con los retratos de las unidades en la UT de su próxima activación, numerados por orden, y los ataques preparados como bandas que acaban en su impacto.",
  "Batalla de La Senda con varias unidades por bando y un rival que prepara un ataque contra una unidad de la compañía.",
  "El jugador mira la línea de tiempo, ve que el impacto rival llega después de dos activaciones suyas, pasa por el retrato para saber a quién golpea y qué lo anula, y mueve a la unidad amenazada fuera del alcance.",
  "Si hay más activaciones de las que caben, las lejanas se agrupan en «más tarde» con su UT; si dos unidades coinciden en la misma UT se muestran una al lado de otra dentro de un corchete que las agrupa.",
  ["La línea de tiempo está encima del tablero y es horizontal", "El orden numerado coincide con el orden real de actuación", "El eje se rotula en UT relativas a «ahora»", "Las unidades que coinciden en una UT se ven todas, sin apilarse, y agrupadas por un corchete", "Un ataque preparado se distingue de una activación normal sin leer texto", "El tooltip de un ataque preparado dice inicio, impacto, objetivo y condiciones de anulación", "Pasar por una acción enseña dónde quedaría la unidad activa"],
  ["REQ-091"], mand=["HU-043"], weak=["HU-063"], rel=["ESP-011", "ESP-012"]),
H('HU-061', "ver-el-alcance-en-el-tablero", "unjugador", "S2", "Ver el alcance en el tablero",
  "Jugador",
  "Distingue de un vistazo adónde puede mover, adónde alcanza su arma y a quién puede golpear",
  "No equivocarse de casilla ni de objetivo",
  "El tablero, centrado y con marco, pinta el movimiento, el alcance de ataque y los objetivos con color, trama y borde distintos, con una leyenda a la vista.",
  "Turno del jugador con una unidad que puede mover y atacar.",
  "El jugador pulsa «Mover» y ve la zona azul con puntos; pulsa su arma y ve la zona naranja rayada y la retícula sobre el rival alcanzable; ataca.",
  "Sin casillas alcanzables o sin objetivos, la acción aparece apagada con el motivo; con la zona de peligro activa, las capas se superponen sin taparse.",
  ["Movimiento y ataque se distinguen también en escala de grises", "Los objetivos válidos llevan retícula", "El tablero está centrado y enmarcado", "La leyenda del tablero es visible sin abrir nada"],
  ["REQ-092"], mand=["HU-043"], weak=[], rel=["ESP-011", "ESP-012"]),
H('HU-062', "consultar-la-ficha-de-una-unidad", "unjugador", "S2", "Consultar la ficha de una unidad",
  "Jugador",
  "Abre un popup con toda la información de una unidad propia o rival",
  "Entender qué puede hacer y por qué tiene esos números",
  "Desde cualquier pantalla en la que aparezca una unidad, el jugador abre su ficha: vida, magia, rango, Experiencia, atributos con su desglose, armas, hechizos, apoyo, afinidad de luz, cicatrices, aflicciones e historial.",
  "El jugador duda de a quién desplegar o a quién atacar.",
  "Pulsa el retrato, lee la ficha, pasa por el Ataque para ver que una reliquia y la luz le suman y un pacto le resta, cierra con Escape y sigue donde estaba.",
  "Si la unidad ha muerto la ficha no se abre y se avisa; una unidad rival no enseña Experiencia ni historial.",
  ["La ficha se abre sin perder la pantalla en curso", "Cada atributo muestra base, modificadores con origen y valor efectivo", "Cada arma muestra daño, alcance, coste en UT y preparación", "Se puede pasar a la unidad siguiente sin cerrar"],
  ["REQ-093"], mand=["HU-063"], weak=["HU-066"], rel=["ESP-011", "ESP-012"]),
H('HU-063', "saber-para-que-sirve-cada-atributo-e-icono", "unjugador", "S2", "Saber para qué sirve cada atributo e icono",
  "Jugador",
  "Consulta el significado de cualquier icono de la interfaz",
  "Aprender el juego sin salir de la partida",
  "Cada icono muestra su nombre y su utilidad al pasar el ratón o enfocarlo, y una leyenda reúne todos los iconos por grupos.",
  "Un jugador nuevo no sabe en qué se diferencian Ataque y Fuerza.",
  "Pasa por el icono de Fuerza y lee que suma daño a cada golpe; pulsa «?» y repasa en la leyenda el resto de atributos.",
  "Si un concepto no tiene icono propio se muestra el genérico de su grupo con su nombre.",
  ["Los ocho atributos tienen icono, nombre completo y explicación", "La leyenda se abre con «?» y con H, y se cierra con Escape", "El texto del tooltip y el de la leyenda son el mismo"],
  ["REQ-090"], mand=["HU-041"], weak=[], rel=["ESP-011", "ESP-012"]),
H('HU-064', "ascender-viendo-que-cambia", "unjugador", "S2", "Ascender viendo qué cambia",
  "Jugador",
  "Elige el atributo que sube viendo antes el efecto en las armas y hechizos de la unidad",
  "Especializar a la unidad con criterio",
  "La pantalla de ascenso enseña la unidad completa, las opciones del punto y, al pasar por cada una, el antes y el después de todo lo que depende de ese atributo.",
  "Una unidad alcanza la Experiencia necesaria tras una batalla.",
  "El jugador pasa por Fuerza y ve «Espada: daño 200–300 → 300–400»; pasa por Afinidad mágica y ve que no cambia ninguna de sus acciones; elige Fuerza y confirma.",
  "Si solo hay una opción válida se explica; si se cierra el juego sin confirmar, el ascenso sigue pendiente al volver.",
  ["Se ven todos los atributos, armas, hechizos y apoyo de la unidad", "Cada opción lista lo que cambia y lo que no, con antes y después", "Los valores coinciden con los reales tras confirmar", "Nada se aplica sin confirmar"],
  ["REQ-094"], mand=["HU-044", "HU-062"], weak=[], rel=["ESP-011", "ESP-012"]),
H('HU-065', "leer-el-tiempo-de-la-senda-en-la-cabecera", "unjugador", "S2", "Leer el tiempo de la senda en la cabecera",
  "Jugador",
  "Consulta en la cabecera el día, la franja, el tramo, el plazo, las provisiones y las plazas de despliegue",
  "Planear marchas y descansos sin hacer cuentas de horas",
  "La cabecera dibuja las cuatro franjas del día y los diez tramos de la franja actual, marca el tramo en curso y el plazo, y enseña la vela de la vigilia, provisiones, plazas, el modo y las reliquias.",
  "El jugador está en el mapa y duda entre dos caminos.",
  "Selecciona una parada, ve en la cabecera que llegaría en el último tramo del ocaso del día 2 y que quedarían 61 tramos de plazo, y marcha.",
  "Con el plazo vencido la cabecera lo dice y explica los refuerzos; sin reliquias la zona lo indica.",
  ["No aparecen horas ni minutos", "La franja y el tramo actuales y el plazo se identifican sin leer texto", "El tramo o la franja de llegada se marca al previsualizar", "Los tramos gastados de la franja actual se distinguen de los que quedan"],
  ["REQ-095"], mand=["HU-046"], weak=["HU-047"], rel=["ESP-011", "ESP-012"]),
H('HU-066', "consultar-reliquias-pactos-y-maldiciones", "unjugador", "S2", "Consultar reliquias, pactos y maldiciones",
  "Jugador",
  "Abre el inventario para ver qué lleva la compañía y qué más existe",
  "Saber qué le está afectando y qué buscar",
  "Un inventario con tres estantes muestra todas las reliquias, pactos y maldiciones, destaca las de la compañía y detalla cada una.",
  "El jugador no recuerda por qué una unidad tiene un punto menos de Iniciativa.",
  "Pulsa las reliquias de la cabecera, ve la maldición iluminada, la pulsa y lee su efecto, a quién afecta y cómo quitarla.",
  "Sin ninguna, el inventario explica cómo se consiguen.",
  ["Se abre desde la cabecera, también en combate", "Distingue las que se llevan, las descubiertas y las sin descubrir", "El detalle dice efecto, afectados y cómo se quita"],
  ["REQ-096"], mand=["HU-065"], weak=["HU-048"], rel=["ESP-011", "ESP-012"]),
H('HU-067', "comprar-plazas-y-desplegar", "unjugador", "S2", "Comprar plazas y desplegar",
  "Jugador",
  "Decide cuáles de sus unidades entran en la batalla según sus plazas, viendo qué rival le espera y lo que costaría una plaza más",
  "Elegir entre potenciar a las que tiene o añadir otra al combate",
  "La pantalla previa a la batalla enseña el rival por asaltos, las plazas compradas y la siguiente con su precio, la compañía con quién entra y quién queda en reserva, y lo que se podría comprar en lugar de la plaza. Las plazas se compran en el mercado y en el campamento.",
  "Batalla contra un rival más numeroso que las plazas disponibles.",
  "En el mercado, el jugador compara la plaza con una enseñanza y una cura y compra la plaza. Antes de la batalla ve que el rival trae dos asaltos de cuatro y seis unidades, mete a su cuarta unidad y empieza. Tras el primer asalto releva a la unidad caída con una de la reserva.",
  "Sin provisiones suficientes la compra no se ofrece y se dice cuánto falta; al intentar meter una unidad de más se avisa y se dice dónde se compra una plaza; una unidad caída en la parada no se puede relevar.",
  ["Se ve el precio de la siguiente plaza y las provisiones antes y después", "No se pueden desplegar más unidades que plazas", "Las unidades en reserva indican que no ganarán Experiencia", "Se muestra el coste de oportunidad de la plaza"],
  ["REQ-080", "REQ-097"], mand=["HU-043", "HU-065"], weak=["HU-062"], rel=["ESP-011", "ESP-012"]),
H('HU-068', "ver-la-experiencia-ganada-y-elegir-el-botin", "unjugador", "S2", "Ver la Experiencia ganada y elegir el botín",
  "Jugador",
  "Revisa qué unidades han ganado Experiencia y elige una recompensa viendo su efecto",
  "Entender el progreso de cada unidad y elegir el botín con datos",
  "Tras la batalla, una pantalla enseña la Experiencia ganada por unidad y las tres opciones de botín con su efecto exacto.",
  "Victoria con dos unidades en reserva.",
  "El jugador ve las barras de las tres unidades que participaron, que una asciende y que las de la reserva no han ganado; pasa por las tres cartas, elige y continúa al ascenso.",
  "Sin carta elegida no se puede continuar.",
  ["La Experiencia ganada se distingue de la que ya tenía", "Las unidades que no participaron se marcan", "Cada carta enseña su efecto por unidad antes de elegir"],
  ["REQ-077", "REQ-098"], mand=["HU-044"], weak=["HU-064"], rel=["ESP-011", "ESP-012"]),
H('HU-069', "comprar-y-descansar-con-el-coste-a-la-vista", "unjugador", "S2", "Comprar y descansar con el coste a la vista",
  "Jugador",
  "Compra en el mercado y elige descanso viendo precio, destinatario y tramos consumidos",
  "Gastar provisiones y tiempo sin sorpresas",
  "El mercado agrupa los artículos por categoría con imagen y precio y lleva una cesta; el descanso enseña tramos, cura, precio y riesgo y marca en la cabecera cuándo acabaría.",
  "La compañía llega herida a un mercado con pocas provisiones.",
  "El jugador mete una cura y una enseñanza en la cesta, ve el resto, paga; pasa por «Acampar hasta el alba», ve la franja marcada y los tramos de plazo que quedarían, y descansa.",
  "Si la cesta supera las provisiones no se puede pagar y se dice cuánto sobra; un descanso que vence el plazo lo avisa antes.",
  ["Cada artículo muestra imagen, destinatario y precio", "La cesta muestra total y resto", "Cada descanso muestra tramos, cura, precio y riesgo", "La cabecera marca el tramo o la franja de fin del descanso"],
  ["REQ-098"], mand=["HU-065"], weak=["HU-066", "HU-067"], rel=["ESP-011", "ESP-012"]),
]


# ----------------------------------------------------------------------------------- render
def slugify(s, maxlen=60):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    if len(s) > maxlen:
        s = s[:maxlen].rsplit("-", 1)[0]
    return s


PAD = " " * 14


def field(name, value, width=70):
    w = textwrap.wrap(value, width=width)
    out = [f"{name + ':':<14}{w[0]}"]
    out += [PAD + l for l in w[1:]]
    return out


def deps_lines(h):
    m = ", ".join(h["mand"]) or "—"
    w = ", ".join(h["weak"]) or "—"
    return [f"Dependencias: Mandatory: {m}", f"{PAD}Weak: {w}"]


def assign_tcs():
    n = TC_START
    for h in HU:
        for t in h["tcs"]:
            t["id"] = f"TC-{n:03d}"
            t["slug"] = slugify(t["titulo"])
            n += 1
    assert n - 1 <= TC_MAX, "rango de TC agotado"


def render_hu(h):
    rel = h["weak"] + h["rel"]
    fm = ["---", f"id: {h['id']}", "type: hu", f"title: {json.dumps(h['titulo'], ensure_ascii=False)}",
          "status: borrador", f"tags: [hu, {h['epica']}, hito-{h['hito']}, iteracion-{HITOS[h['hito']][3]}]", "relations:",
          f"  traces_to: [{', '.join(h['reqs'])}]"]
    if h["mand"]:
        fm.append(f"  depends_on: [{', '.join(h['mand'])}]")
    if rel:
        fm.append(f"  related: [{', '.join(rel)}]")
    fm.append("---")
    body = [f"# {h['id']} — {h['titulo']}", "", "```text", f"ID:           {h['id']}"]
    body += field("Título", h["titulo"])
    body += field("Actor", h["actor"])
    body += field("Acción", h["accion"])
    body += field("Beneficio", h["beneficio"])
    body += field("Descripción", h["desc"])
    body += field("Escenario", h["escenario"])
    body += field("Happy Path", h["happy"])
    body += field("Errores", h["errores"])
    for i, c in enumerate(h["criterios"]):
        cw = textwrap.wrap(c, width=68)
        body.append(("Criterios:    - " if i == 0 else PAD + "- ") + cw[0])
        body += [PAD + "  " + l for l in cw[1:]]
    body += deps_lines(h)
    body.append("```")
    hname, fase, esp, _ = HITOS[h["hito"]]
    tcs = HITOS_SIN_TC.get(h["hito"]) or " · ".join(f"[[{t['id']}]] ({'camino feliz' if t['camino'] == 'h' else 'camino de error'}, "
                     f"{NIVELES[t['nivel']][0]})" for t in h["tcs"])
    body += ["", f"- **Hito:** {h['hito']} — {hname} (fase {fase} de [[{esp}]])",
             f"- **Épica:** {EPICAS[h['epica']]}",
             f"- **Requisitos:** {', '.join('[[' + r + ']]' for r in h['reqs'])}",
             f"- **Casos de test:** {tcs}"]
    if rel:
        body.append(f"- **Relacionado:** {', '.join('[[' + x + ']]' for x in rel)}")
    body.append("")
    return "\n".join(fm + [""] + body)


# Casos ya implementados: la definición generada se sustituye por la real (status vigente, sin el tag
# pendiente-implementacion, datos/pasos/resultado/evidencia de la implementación y su data set). Así gen_hu.py sigue
# siendo idempotente (TC-006) y la fuente de verdad. F4 carril S (ESP-006, DEC-036..038): TC-119/120/133..136;
# F4 carril C: TC-131/132. Claves opcionales: tags (extra), depends_on, implemented_by, related.
IMPLEMENTADOS = {
    "TC-119": {
        "nivel_txt": "unitario (Vitest: packages/rules-core/test/spells-victory.test.ts)",
        "datos": "Mago de prueba AM 3 (300 PM) con `spell.testBolt` (100 PM, área cruz radio 1) y dos enemigos AM 1 en el área; tiradas 0.9/0.5. Variante con `castUt: 14` en el hechizo.",
        "pasos": "Decidir Cast sobre la casilla central; repetir con el catálogo cuyo hechizo tiene `castUt` propio y comparar con `castCost`.",
        "esperado": "PM 200; SpellCast con 200 PV a cada enemigo; la activación cuesta `rules.costs.cast` (8) sin `castUt` y `initiativeCost(14, INI)` con `castUt: 14` (ESP-006 T4.4).",
        "evidencia": "`tests/evidence/<fecha>/TC-119/vitest.log` (lo genera `tests/run_tests.py` a partir de `tests/results/unit.json`).",
        "estado": "implementado en F4 (carril S, 2026-11-17).",
    },
    "TC-120": {
        "nivel_txt": "unitario (Vitest: packages/rules-core/test/spells-victory.test.ts)",
        "datos": "Mago con 50 PM; otro con PM suficientes y tirada de fallo 0.05 < 0.1; hechizo con `castUt` 0, 30 y 31.",
        "pasos": "Decidir Cast en cada caso y avanzar la pila; validar el hechizo con `SpellSchema`.",
        "esperado": "Rechazo PM_INSUFICIENTES sin cambios; SpellFailed con su efecto de fallo y la pila sigue; `castUt` fuera de 1..30 no pasa el esquema.",
        "evidencia": "`tests/evidence/<fecha>/TC-120/vitest.log`.",
        "estado": "implementado en F4 (carril S, 2026-11-17).",
    },
    "TC-133": {
        "nivel_txt": "integración (Vitest: apps/server/test/units.test.ts, servidor real en memoria con proveedor OAuth falso)",
        "depends_on": ["DS-006", "DS-007"],
        "datos": "Usuaria `ana133` del proveedor falso; paquete válido DS-006 (`unit-bundle-valido.json`); versión 2 con fuerza de ballesta 4 y coste base 40.",
        "pasos": "POST /units; PUT /units/:unitId con la versión 2; GET /units/:unitId/versions y GET /units/mine; intentar UPDATE de la fila de la versión 1 en SQLite.",
        "esperado": "201 versión 1 con id `unit.p<autor>_ballestero_ana` y arma `weapon.p<autor>_ballestero_ana_ballesta`; 201 versión 2 con el mismo id; el catálogo vigente trae el arma de la versión 2; versiones 1 y 2 con autor `ana133`; la fila de la versión 1 no cambia y el UPDATE falla (versiones inmutables, DEC-037).",
        "evidencia": "`tests/evidence/<fecha>/TC-133/` (`http.log` con peticiones y respuestas, `versiones.json`).",
        "estado": "implementado en F4 (carril S, 2026-11-17); la parte E2E del editor la cubre el carril C.",
    },
    "TC-134": {
        "nivel_txt": "integración (Vitest: apps/server/test/units.test.ts)",
        "depends_on": ["DS-006", "DS-007"],
        "datos": "Paquetes manipulados enviados directamente a la API: coste base 10 < mínimo (`unit-bundle-coste-insuficiente.json`), ATQ 8 y suma 24 (`unit-bundle-fuera-de-balance.json`), ATQ 15 y fuerza 12 (`unit-bundle-invalido.json`).",
        "pasos": "POST /units con cada paquete y contar las unidades de la autora.",
        "esperado": "422 UNIDAD_INVALIDA con errores por campo (`unit.baseCost` COSTE_INSUFICIENTE, `unit.baseAttrs.ATQ` LIMITE_BALANCE, `unit.baseAttrs.ATQ` ESQUEMA); no se guarda nada. La unidad manipulada en la base de datos la cubre TC-310.",
        "evidencia": "`tests/evidence/<fecha>/TC-134/` (`http.log`, `rechazos.json`).",
        "estado": "implementado en F4 (carril S, 2026-11-17).",
    },
    "TC-135": {
        "nivel_txt": "unitario + integración (Vitest: packages/content/src/pointBuy.test.ts y apps/server/test/units.test.ts)",
        "depends_on": ["DS-006", "DS-007"],
        "datos": "Las 8 unidades originales del catálogo migrado; catálogo serializado como lo recibe el cliente (GET /catalog); paquete `unit-bundle-hechicera.json`.",
        "pasos": "Calcular `costBreakdown` en el catálogo y en su copia JSON; POST /units/validate y `validateUnitBundle` en el cliente con el catálogo de GET /catalog.",
        "esperado": "El desglose suma exactamente el total; mismo mínimo y mismo desglose en cliente y servidor (una sola implementación, DEC-038); sin `rules.pointBuy` el cálculo falla con error claro; un hechizo inservible no abarata la unidad. El coste final por rango (base × multiplicador) lo cubre `unitCost` de protocol (F3).",
        "evidencia": "`tests/evidence/<fecha>/TC-135/` (`desgloses.json`, `servidor-vs-cliente.json`, `http.log`).",
        "estado": "implementado en F4 (carril S, 2026-11-17).",
    },
    "TC-136": {
        "nivel_txt": "unitario + calibración (Vitest: packages/content/src/pointBuy.test.ts; `pnpm --filter @perfectday/sim calibrate`)",
        "depends_on": ["DS-006", "DS-007"],
        "datos": "Las 8 unidades originales; `unit-bundle-coste-insuficiente.json` (coste base 10 con mínimo 25).",
        "pasos": "Calcular el mínimo de las originales; validar el paquete con coste insuficiente; ejecutar el script de calibración (duelos asimétricos).",
        "esperado": "Las 8 originales a ±15 % de su coste (−13,3 % … +13,3 %); el paquete se rechaza con COSTE_INSUFICIENTE en `unit.baseCost` y el mínimo en el mensaje; `tests/results/pointbuy-calibration.json` con la tabla y las tasas de victoria.",
        "evidencia": "`tests/evidence/<fecha>/TC-136/` (`originales-point-buy.json`, `coste-insuficiente.json`) y `tests/results/pointbuy-calibration.json`.",
        "estado": "implementado en F4 (carril S, 2026-11-17).",
    },
    # F4 carril C (editor con el servidor falso) + integración F4 (variantes contra el servidor real: TC-340/341).
    "TC-131": {
        "nivel_txt": "E2E (Playwright; servidor falso del cliente en F4 carril C, servidor real en la integración)",
        "tags": ["f4"],
        "depends_on": ["DS-320"],
        "implemented_by": ["tests/e2e/f4-editor.spec.ts"],
        "related": ["DEC-039", "DEC-040"],
        "datos": "Servidor falso del cliente (`?falso=1`, [[DS-320]]): jugadora «Ana» con el proveedor de pruebas; catálogo migrado; arquero original como base. Contra el servidor real (dos navegadores, «Elena» y «Fede») en [[TC-340]].",
        "pasos": "Ana abre el editor desde la portada, duplica el arquero, crea el arma nueva «Arco largo» (manhattan 2–4: con 2–5 serían 56 casillas, por encima del límite de balance de 40, [[DEC-038]]) y la pone como acción 1, elige el sprite `sprite.archer.2`, declara el coste mínimo con «Ajustar al mínimo», espera la validación y publica; vuelve al lobby, crea partida contra la IA y compone su ejército con la unidad publicada; juega.",
        "esperado": "Validación en vivo sin errores, coste mínimo y ficha visibles; publicación aceptada (versión 1, id `unit.p…`); la unidad aparece en la creación de ejército con «Ana · v1» sin reiniciar nada; el rival la usa también y el tablero la dibuja con `sprite.archer.2` (las originales, con la inicial).",
        "evidencia": "`tests/evidence/<fecha>/TC-131/` (capturas: mis unidades vacía, editor válido, publicada, ejército, partida con sprite). E2E: `tests/e2e/f4-editor.spec.ts`.",
        "estado": "implementado (F4 carril C, 2026-11-17) con el servidor falso; la variante contra el servidor real es [[TC-340]] (integración F4).",
    },
    "TC-132": {
        "nivel_txt": "E2E (Playwright; servidor falso del cliente en F4 carril C, servidor real en la integración)",
        "tags": ["f4"],
        "depends_on": ["DS-320"],
        "implemented_by": ["tests/e2e/f4-editor.spec.ts"],
        "related": ["DEC-039", "DEC-040"],
        "datos": "Servidor falso ([[DS-320]]): unidad nueva con ATQ 15 (fuera de 0–10) y nombre vacío.",
        "pasos": "Rellenar el formulario e intentar publicar; corregir los dos campos. El rechazo de la API por campo se cubre en TC-332/TC-333 (servidor falso) y, contra el servidor real, en [[TC-341]] y [[TC-342]].",
        "esperado": "Mensajes «Como máximo 10.» en ATQ y «Al menos 1 carácter.» en el nombre, dos errores en el resumen, sin ficha y botón de publicar deshabilitado; al corregir, validación «válida» y botón habilitado.",
        "evidencia": "`tests/evidence/<fecha>/TC-132/` (capturas de errores por campo y de la unidad corregida). E2E: `tests/e2e/f4-editor.spec.ts`.",
        "estado": "implementado (F4 carril C, 2026-11-17) con el servidor falso; la variante contra el servidor real es [[TC-341]] (integración F4).",
    },
}


def render_tc(h, t):
    camino = "happy-path" if t["camino"] == "h" else "error-path"
    nivel_tag, nivel_txt, evid = NIVELES[t["nivel"]]
    hname, fase, _, _ = HITOS[h["hito"]]
    imp = IMPLEMENTADOS.get(t["id"])
    rels = [f"  traces_to: [{', '.join([h['id']] + h['reqs'])}]"]
    for key in ("depends_on", "implemented_by", "related"):
        if imp and imp.get(key):
            rels.append(f"  {key}: [{', '.join(imp[key])}]")
    extra_tags = "".join(f", {x}" for x in (imp.get("tags", []) if imp else []))
    fm = ["---", f"id: {t['id']}", "type: test", f"title: {json.dumps(t['titulo'], ensure_ascii=False)}",
          "status: vigente" if imp else "status: borrador",
          f"tags: [test, hu, {camino}, nivel-{nivel_tag}, hito-{h['hito']}{extra_tags if imp else ', pendiente-implementacion'}]",
          "relations:", *rels, "---"]
    body = [f"# {t['id']} — {t['titulo']}", "",
            f"- **Tipo:** {'camino feliz' if t['camino'] == 'h' else 'camino de error'}",
            f"- **Nivel:** {imp['nivel_txt'] if imp else nivel_txt}",
            f"- **Historia de usuario:** [[{h['id']}]] — {h['titulo']}",
            f"- **Requisitos:** {', '.join('[[' + r + ']]' for r in h['reqs'])}",
            f"- **Hito:** {h['hito']} — {hname} (se implementa en la fase {fase})",
            f"- **Datos de prueba:** {imp['datos'] if imp else t['datos']}",
            f"- **Pasos:** {imp['pasos'] if imp else t['pasos']}",
            f"- **Resultado esperado:** {imp['esperado'] if imp else t['esperado']}",
            (f"- **Evidencia:** {imp['evidencia']}" if imp
             else f"- **Evidencia:** se guardará en `tests/evidence/<fecha>/{t['id']}/` ({evid})."),
            (f"- **Estado:** {imp['estado']}" if imp
             else f"- **Estado:** pendiente de implementación (definición de la fase F0; `tests/run_tests.py` no lo ejecuta todavía)."),
            ""]
    return "\n".join(fm + [""] + body)


def read_reqs():
    reqs = {}
    for f in sorted(glob.glob(os.path.join(REQS, "REQ-*.md"))):
        text = open(f, encoding="utf-8").read()
        rid = re.search(r"^id: (\S+)", text, re.M).group(1)
        title = json.loads(re.search(r"^title: (.+)$", text, re.M).group(1))
        tags = re.search(r"^tags: \[(.*)\]", text, re.M).group(1)
        it = re.search(r"iteracion-(\d+)", tags).group(1)
        reqs[rid] = dict(file=os.path.basename(f), title=title, it=it, it1=it == "1")
    return reqs


def check(reqs):
    ids = [h["id"] for h in HU]
    assert len(ids) == len(set(ids)), "HU duplicadas"
    for h in HU:
        assert h["hito"] in HITOS and h["epica"] in EPICAS, h["id"]
        for d in h["mand"] + h["weak"]:
            assert d in ids and d != h["id"], f"{h['id']}: dependencia {d} no existe"
        for r in h["reqs"]:
            it = HITOS[h["hito"]][3]
            assert r in reqs and reqs[r]["it"] == it, f"{h['id']}: {r} no es un REQ de iteración {it}"
        if h["hito"] in HITOS_SIN_TC:
            assert not h["tcs"], f"{h['id']}: las HU del hito {h['hito']} no llevan casos generados"
        else:
            assert any(t["camino"] == "h" for t in h["tcs"]) and any(t["camino"] == "e" for t in h["tcs"]), h["id"]
    covered = {r for h in HU for r in h["reqs"]}
    missing = sorted(r for r, m in reqs.items() if m["it1"] and r not in covered)
    assert not missing, f"REQ de iteración 1 sin HU: {missing}"
    # dependencias obligatorias sin ciclos
    state = {}

    def visit(i, path):
        if state.get(i) == 1:
            raise AssertionError(f"ciclo de dependencias: {' -> '.join(path + [i])}")
        if state.get(i) == 2:
            return
        state[i] = 1
        for d in next(h for h in HU if h["id"] == i)["mand"]:
            visit(d, path + [i])
        state[i] = 2
    for i in ids:
        visit(i, [])


def render_index(reqs):
    hu_file = {h["id"]: f"{h['id']}-{h['slug']}.md" for h in HU}
    idx = ["---", "id: HU-INDEX", "type: indice", "title: Índice de historias de usuario", "status: vigente",
           "tags: [indice, hu, iteracion-1]", "relations:", "  refines: [OKF-INDEX]",
           "  related: [REQ-INDEX, ESP-003, FEAT-001]", "---", "",
           "# Historias de usuario de la iteración 1", "",
           "Generado por `tools/gen_hu.py` (fuente de verdad: editar allí y regenerar). Tarea T0.3 de [[ESP-003]].",
           "Cada HU traza a sus requisitos ([[REQ-INDEX]]), indica su hito (H1..H5) y tiene al menos un caso de test de camino feliz y otro de camino de error en `tests/cases/` (TC-100..TC-299, pendientes de implementación).", ""]
    for e, name in EPICAS.items():
        hs = [h for h in HU if h["epica"] == e]
        idx += [f"## {name}", "", "| ID | Título | Actor | Requisitos | Hito | Casos de test |", "|---|---|---|---|---|---|"]
        for h in hs:
            tcs = (HITOS_SIN_TC[h["hito"]].split(",")[0] if h["hito"] in HITOS_SIN_TC
                   else ", ".join(f"{t['id']} ({'F' if t['camino'] == 'h' else 'E'})" for t in h["tcs"]))
            idx.append(f"| [{h['id']}]({hu_file[h['id']]}) | {h['titulo']} | {h['actor']} | "
                       f"{', '.join(h['reqs'])} | {h['hito']} | {tcs} |")
        idx.append("")
    idx += ["F = camino feliz · E = camino de error.", "",
            "## Matriz de trazabilidad REQ ↔ HU", "",
            "Requisitos de la iteración 1 y los de la iteración 2 que tienen HU (La Senda: REQ-075 y los de La Senda v2); el resto de la iteración 2 queda fuera.", "",
            "| Requisito | Título | Historias de usuario | Hito |", "|---|---|---|---|"]
    for rid in sorted(r for r in reqs if reqs[r]["it1"] or any(r in h["reqs"] for h in HU)):
        hs = [h for h in HU if rid in h["reqs"]]
        idx.append(f"| [{rid}](../requisitos/{reqs[rid]['file']}) | {reqs[rid]['title']} | "
                   f"{', '.join(f'[{h['id']}]({hu_file[h['id']]})' for h in hs)} | "
                   f"{', '.join(sorted({h['hito'] for h in hs}))} |")
    idx += ["", "## Resumen por hito", "", "| Hito | Nombre | HU | Casos de test |", "|---|---|---:|---:|"]
    for k, (name, _, _, _) in HITOS.items():
        hs = [h for h in HU if h["hito"] == k]
        idx.append(f"| {k} | {name} | {len(hs)} | {sum(len(h['tcs']) for h in hs)} |")
    n_tc = sum(len(h["tcs"]) for h in HU)
    n_h = sum(1 for h in HU for t in h["tcs"] if t["camino"] == "h")
    idx += ["", f"- Total: {len(HU)} HU y {n_tc} casos de test ({n_h} de camino feliz, {n_tc - n_h} de camino de error).",
            f"- Niveles: {sum(1 for h in HU for t in h['tcs'] if t['nivel'] == 'u')} unitarios, "
            f"{sum(1 for h in HU for t in h['tcs'] if t['nivel'] == 'i')} de integración, "
            f"{sum(1 for h in HU for t in h['tcs'] if t['nivel'] == 'e')} E2E.", "",
            "## Grafo de dependencias", "",
            "Flecha continua: dependencia obligatoria (Mandatory, `depends_on`); discontinua: dependencia débil (Weak). La flecha va de la HU requerida a la que la necesita.", "",
            "```mermaid", "graph LR"]
    for k, (name, _, _, _) in HITOS.items():
        idx.append(f"  subgraph {k}[\"{k} {name}\"]")
        for h in HU:
            if h["hito"] == k:
                idx.append(f"    {h['id'].replace('-', '')}[\"{h['id']} {h['titulo']}\"]")
        idx.append("  end")
    for h in HU:
        for d in h["mand"]:
            idx.append(f"  {d.replace('-', '')} --> {h['id'].replace('-', '')}")
        for d in h["weak"]:
            idx.append(f"  {d.replace('-', '')} -.-> {h['id'].replace('-', '')}")
    idx += ["```", ""]
    return "\n".join(idx)


def main():
    reqs = read_reqs()
    assign_tcs()
    check(reqs)
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if re.match(r"HU-\d{3}-.*\.md$", f):
            os.remove(os.path.join(OUT, f))
    for f in os.listdir(CASES):
        if re.match(r"TC-[12]\d\d-.*\.md$", f):
            os.remove(os.path.join(CASES, f))
    for h in HU:
        with open(os.path.join(OUT, f"{h['id']}-{h['slug']}.md"), "w", encoding="utf-8") as fh:
            fh.write(render_hu(h))
        for t in h["tcs"]:
            with open(os.path.join(CASES, f"{t['id']}-{t['slug']}.md"), "w", encoding="utf-8") as fh:
                fh.write(render_tc(h, t))
    with open(os.path.join(OUT, "INDEX.md"), "w", encoding="utf-8") as fh:
        fh.write(render_index(reqs))
    n_tc = sum(len(h["tcs"]) for h in HU)
    print(f"{len(HU)} HU generadas en {OUT}; {n_tc} casos de test (TC-{TC_START}..TC-{TC_START + n_tc - 1}) en {CASES}")


if __name__ == "__main__":
    main()
