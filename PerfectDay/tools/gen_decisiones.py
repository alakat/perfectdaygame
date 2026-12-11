#!/usr/bin/env python3
"""Genera decisions/DEC-*.md e INDEX.md (fuente de verdad de las decisiones de la iteración 1).
Las decisiones nuevas posteriores (DEC-036 en adelante) se escriben a mano siguiendo el mismo formato: este script
no las toca y el índice las incluye leyendo su frontmatter (área en AREAS_MANUALES)."""
import json, os, re, textwrap
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "decisions")
FECHA = "2026-11-07"
# fecha de registro distinta de FECHA
FECHAS = {"DEC-020": "2026-11-15", "DEC-021": "2026-11-15", "DEC-022": "2026-11-15", "DEC-023": "2026-11-15", "DEC-024": "2026-11-15", "DEC-025": "2026-11-16", "DEC-026": "2026-11-16", "DEC-027": "2026-11-16", "DEC-028": "2026-11-16", "DEC-029": "2026-11-16", "DEC-030": "2026-11-16", "DEC-031": "2026-11-16", "DEC-032": "2026-11-16", "DEC-033": "2026-11-16", "DEC-034": "2026-11-16", "DEC-035": "2026-11-16"}
# decisiones tomadas o confirmadas por Miki el 2026-11-07 sobre las preguntas abiertas
DECIDIDAS_07 = {"DEC-007", "DEC-014", "DEC-015", "DEC-016", "DEC-017", "DEC-018", "DEC-019"}
# todas vigentes desde la aprobación de Miki del 2026-11-15
# DEC-034: reglas de preparación propuestas por el agente de F3, aprobadas por Miki el 2026-11-17 (héroe opcional)
VIGENTES = {f"DEC-{n:03d}" for n in range(1, 36)}
# texto literal de «Estado:» cuando no sirve el genérico
ESTADOS = {"DEC-034": "vigente"}
# (id, slug, nivel, área, título, decisión, razón, especificación, reqs, código, relacionadas, tags)
D = [
("DEC-001","reimplementar-desde-cero","alta","estrategia","Reimplementar desde cero",
 "No se porta el código Java: se reescribe el juego desde cero. El código y los datos originales son la especificación de referencia de las reglas (documentada en okf/juego).",
 "El original no compila tal cual (repos Maven caídos, Java 1.6, dependencias de 2007), su multijugador depende de Google Talk (extinto) y su arquitectura (ThreadGroups como service locator, XStream) no sirve para un servidor autoritativo. Lo valioso son las reglas y el contenido, no el código. Descartado: modernizar el Java (Java 21 + LibGDX/JavaFX), porque mantiene la deuda y no aporta web ni reglas compartidas.",
 "okf/juego/ANA-000, ANA-011", ["REQ-025"], "-", ["DEC-002","DEC-007"], ["estrategia"]),
("DEC-002","pila-tecnologica-typescript","alta","tecnologia","Pila TypeScript: Colyseus + Phaser 4 + React",
 "Monorepo TypeScript (pnpm workspaces): núcleo de reglas puro compartido, servidor autoritativo Node + Colyseus, cliente web Phaser 4 (tablero) + React (menús, lobby, editor de unidades), esquemas Zod, persistencia SQLite con Drizzle (PostgreSQL cuando haya despliegue multiinstancia), Vitest + Playwright, Docker Compose. Antes de cerrar el servidor se hace un spike de 1-2 días Colyseus frente a Nakama.",
 "Un mismo lenguaje en cliente, servidor, IA, simulador y tests permite compartir el núcleo de reglas determinista (resaltados y previsualizaciones idénticos a lo que valida el servidor). El navegador elimina la instalación y facilita probar el multijugador con dos pestañas y Playwright (evidencias). Un editor de unidades es esencialmente formularios sobre un esquema: terreno natural de React. Alternativas: Godot 4.6 integral (mejor curva para Miki y mejor para arte/animación, pero editor y backend más costosos y peor E2E web); Nakama (cubre cuentas/chat/matchmaking, pero su runtime TS es una VM ES5 sin Node que dificulta compartir el núcleo); Unity (sin ventaja proporcional). Segunda opinión de ChatGPT coincidente (A: 9-10 en reglas compartidas, editor y tests).",
 "okf/plan/ESP-001", ["REQ-070","REQ-073","REQ-074"], "(futuro) package.json, apps/*, packages/*", ["DEC-003","DEC-009"], ["tecnologia"]),
("DEC-003","servidor-autoritativo","alta","multijugador","Servidor autoritativo y un jugador como caso particular",
 "Un servidor dedicado ejecuta el núcleo de reglas y valida toda intención; los clientes no deciden nada. La partida contra IA usa el mismo servidor y protocolo, con la IA como un cliente más que envía intenciones.",
 "El original era P2P con el jugador anfitrión como 'servidor' que confiaba en movimientos, costes y tiradas del rival, y con dos rutas de código (multijugador / un jugador). El multijugador es obligatorio en la iteración 1: hacer del modo un jugador un caso del multijugador elimina la duplicación y obliga a que el protocolo sea completo desde el principio.",
 "okf/plan/ESP-002", ["REQ-030","REQ-040","REQ-023"], "(futuro) apps/server", ["DEC-004","DEC-008","DEC-009"], ["multijugador","arquitectura"]),
("DEC-004","protocolo-con-esquema","alta","multijugador","Protocolo con esquema versionado",
 "WebSocket con mensajes tipados validados por esquemas Zod compartidos: {v, matchId, seq, type, payload}. Las entidades viajan por ID. Prohibida la deserialización de objetos arbitrarios.",
 "XStream 1.3 deserializaba grafos de objetos enviados por el rival (ejecución remota de código) y acoplaba la red al modelo interno. Un esquema versionado permite validar, evolucionar y testear el protocolo con clientes falsos.",
 "okf/plan/ESP-002", ["REQ-035","REQ-071"], "(futuro) packages/protocol", ["DEC-003"], ["multijugador","seguridad"]),
("DEC-005","contenido-data-driven","alta","contenido","Contenido 100 % data-driven con primitivas parametrizables",
 "Todo el contenido, incluidas las clases de unidad, se define en un catálogo de datos validado por el esquema de contenido. El código solo implementa primitivas parametrizables (formas de alcance, fórmulas de impacto/daño con coeficientes, modificadores sobre cualquier atributo, efectos periódicos, condiciones de victoria). No hay clases por unidad, arma o estado.",
 "Crear unidades nuevas es requisito obligatorio. En el original, una clase de unidad nueva (enum MiniType), un alcance, una fórmula o un estado activo exigían Java y recompilar, y los errores de datos daban NPE o System.exit(0). Las funciones originales (simple/high/fire_ball) solo difieren en constantes, así que caben como parámetros.",
 "okf/plan/ESP-004", ["REQ-020","REQ-021","REQ-022","REQ-005","REQ-009"], "(futuro) packages/content", ["DEC-007","DEC-012"], ["contenido","unidades"]),
("DEC-006","conservar-linea-de-tiempo","alta","reglas","Conservar la línea de tiempo con pila de activación",
 "Se conserva el modelo sin rondas: pila de activación ordenada por UT, coste en UT por acción y la iniciativa como reductor del coste (fórmula original). Se mantienen también el combate en dos fases, los apoyos posicionales, los ataques preparados y el contraataque sin cadena.",
 "Es la identidad del juego y lo que lo diferencia de un táctico por rondas. Funcionaba en el original. Su naturaleza por eventos encaja con un servidor autoritativo (cada suceso es un paso atómico).",
 "okf/juego/ANA-002, ANA-004", ["REQ-001","REQ-002","REQ-004","REQ-006","REQ-007","REQ-008"], "(futuro) packages/rules-core", ["DEC-009"], ["reglas"]),
("DEC-007","valores-canonicos-y-bugs","media","reglas","Valores canónicos y corrección de bugs de reglas",
 "Los valores de contenido canónicos son los de la ruta data-driven (PerfectDay_MinisDatabase); se descartan los hardcodeados (CombatActionFactory, basic-attributes). Los bugs de reglas se corrigen, no se replican: lanza en cruz de radio 2, área de hechizo centrada en el objetivo, descuento de PM, suelo 0 en atributos, estados instanciados por víctima, retirar auras de unidades muertas, pesos de progresión que sumen 1.",
 "Las dos rutas divergían (p. ej. hacha fuerza 4/prepara 8 en datos frente a 1/10 en código). Confirmado por Miki (coautor del original) el 2026-11-07: ninguno de los bugs era intencional; se corrigen lanza, área de hechizo y PM. Los tres bugs dudosos restantes se resuelven en DEC-018.",
 "okf/juego/ANA-006, ANA-011", ["REQ-005","REQ-009","REQ-010","REQ-014","REQ-025"], "(futuro) tools/migrate-properties", ["DEC-005","DEC-001"], ["reglas","contenido"]),
("DEC-008","rng-semilla-servidor","media","reglas","Aleatoriedad con semilla solo en el servidor",
 "Un PRNG reproducible con semilla por partida, inyectado en el núcleo de reglas y ejecutado solo en el servidor; cada tirada se registra en el evento de dominio que la usa.",
 "Permite tests deterministas con evidencias, repeticiones, auditoría y depuración de partidas. En el original MasterRoll era un singleton global y algunas tiradas (¡A por ellos!) se hacían en el cliente.",
 "okf/plan/ESP-002", ["REQ-013","REQ-039"], "(futuro) packages/rules-core/rng", ["DEC-003","DEC-009"], ["reglas","multijugador"]),
("DEC-009","nucleo-reglas-eventos","alta","arquitectura","Núcleo de reglas puro y eventos de dominio",
 "El núcleo de reglas es una función pura (estado, intención, rng) → eventos de dominio, más un reductor (estado, evento) → estado, compartidos por servidor, cliente, IA y tests. El servidor persiste intenciones aceptadas, eventos, semilla y versión de catálogo; el estado sincronizado por Colyseus es solo una proyección para los clientes, nunca la fuente de la repetición.",
 "Separar comando → eventos → estado da repetición, reconexión por instantánea + eventos, tests de determinismo y simulaciones masivas de balance sin interfaz. Advertencia recogida de la segunda opinión: el Schema de Colyseus transmite parches del estado actual y no es un historial válido.",
 "okf/plan/ESP-002", ["REQ-001","REQ-039","REQ-072"], "(futuro) packages/rules-core", ["DEC-002","DEC-006","DEC-008"], ["arquitectura"]),
("DEC-010","terreno-y-mapas","media","mapas","Terreno en datos, mapas Tiled y generador en iteración 2",
 "Terrenos definidos en el catálogo con propiedades de juego; mapas en Tiled JSON multicapa (terreno, objetos, zonas de despliegue) editados con Tiled; un único sistema de coordenadas (x a la derecha, y hacia abajo). El generador procedural (base MapTools + BFS + semilla) pasa a la iteración 2.",
 "Había tres taxonomías de terreno incompatibles y ejes contradictorios. Tiled evita construir un editor de mapas propio. El generador no es imprescindible para el MVP: con 3 mapas hechos a mano basta.",
 "okf/juego/ANA-003", ["REQ-050","REQ-051","REQ-052"], "(futuro) packages/content/maps", ["DEC-005","DEC-012"], ["mapas"]),
("DEC-011","que-no-se-porta","media","estrategia","Qué no se porta",
 "No se portan: el motor 3D jPCT y sus módulos, los sprites e iconos actuales, la web de foros de Google App Engine, la enciclopedia serializada (solo se migra su texto), el lanzador Swing ni el transporte XMPP. No habrá versión 3D en ningún caso ([[DEC-020]]). Se conservan como ideas la cola de animaciones bloqueante/concurrente, el auto-tiling por cuadrantes y los conceptos de UX (pila visible, barra de UT, resaltados).",
 "El motor 3D era un prototipo sin assets; los sprites están duplicados y con posible riesgo de licencia (estilo RPG Maker); la web GAE no arrancaba y solo era un foro; Google Talk ya no existe.",
 "okf/juego/ANA-010, ANA-008", ["REQ-026"], "-", ["DEC-001","DEC-020"], ["estrategia","assets"]),
("DEC-012","alcance-mvp","alta","estrategia","Alcance de la iteración 1 de desarrollo (MVP)",
 "La iteración 1 entrega: multijugador 1v1 online completo (cuentas OAuth, lobby, salas, chat, preparación, ejércitos validados, despliegue, reconexión), partida contra IA heurística, núcleo de reglas completo (incluidos hechizos como Should), catálogo migrado, editor de unidades con validación y coste, 3 mapas Tiled, registro de eventos y arte pixel art generado con IA (DEC-019). Incluye también «¡A por ellos!» (regla central del juego). Quedan para la iteración 2: misiones con contenido, generador procedural, enciclopedia, visor de repeticiones avanzado, ranking. Se construye primero un vertical slice (1v1 con 2 unidades fijas, reconexión y repetición determinista) y después el resto.",
 "Multijugador y creación de unidades son obligatorios por petición de Miki. El vertical slice reduce el riesgo de sobrealcance en un proyecto hobby de baja prioridad (recomendación coincidente de la segunda opinión). Ajuste de Miki al aprobarla (2026-11-15): «¡A por ellos!» entra en el MVP porque es una regla central del juego, no un añadido.",
 "okf/plan/ESP-003", ["REQ-030","REQ-022","REQ-040","REQ-012"], "-", ["DEC-002","DEC-005","DEC-010","DEC-020"], ["estrategia","alcance"]),
("DEC-013","estructura-documental","media","documentacion","Estructura documental del proyecto",
 "La documentación vive en un OKF en okf/ (juego = análisis, requisitos, plan, acciones), con decisiones en decisions/, glosario en GLOSARIO.md y tests en tests/. Requisitos y decisiones de la iteración 1 se generan desde tools/gen_requisitos.py y tools/gen_decisiones.py; tools/validate_okf.py valida frontmatter y que todas las relaciones resuelvan.",
 "Un único grafo parseable (aristas tipadas en frontmatter) sirve a la vez para lectura humana (md2html), para cargar contexto en sesiones futuras y para comprobar automáticamente que no hay enlaces rotos.",
 "okf/INDEX.md", ["REQ-072"], "tools/gen_requisitos.py, tools/gen_decisiones.py, tools/validate_okf.py", [], ["documentacion"]),
("DEC-014","sin-linea-de-vision","media","reglas","Sin línea de visión ni bloqueo por terreno",
 "Se mantiene el comportamiento original: los alcances ignoran el terreno y las unidades interpuestas. El terreno solo afecta al coste de movimiento. El esquema de terreno no modela la línea de visión en esta versión.",
 "Decisión de Miki (2026-11-07) entre activar (configurable por terreno), mantener desactivada o solo cobertura: prima la fidelidad al original y la simplicidad del MVP. Si se quiere más profundidad táctica tras jugarlo, se sustituirá esta decisión.",
 "okf/juego/ANA-003", ["REQ-005","REQ-050"], "(futuro) packages/rules-core/reach", ["DEC-006","DEC-010"], ["reglas"]),
("DEC-015","coste-movimiento-fijo","media","reglas","Coste de movimiento fijo",
 "Mover cuesta siempre el coste base (10 UT antes de iniciativa), independientemente de las casillas recorridas, como en el original.",
 "Decisión de Miki (2026-11-07). Conserva el ritmo del original y simplifica la previsualización de la barra de coste en UT. Alternativas descartadas: proporcional a la distancia y por tramos; revisables tras el playtest del MVP.",
 "okf/juego/ANA-002", ["REQ-002","REQ-003","REQ-062"], "(futuro) packages/rules-core/movement", ["DEC-006"], ["reglas"]),
("DEC-016","unidades-compartidas","alta","contenido","Unidades de jugador compartidas libremente",
 "Toda unidad creada en el editor que supere la validación del servidor se publica en un catálogo compartido y cualquier jugador puede usarla en sus ejércitos. Mitigaciones obligatorias: coste mínimo point-buy calculado por el servidor, validación de esquema y límites de balance, autoría visible, versionado inmutable (editar crea versión nueva) y filtro básico de nombres y descripciones.",
 "Decisión de Miki (2026-11-07) frente a privadas, publicables con revisión o pactadas por sala. Maximiza el valor del editor desde el MVP. Riesgo asumido: unidades desequilibradas si la fórmula point-buy es débil; se mitiga calibrándola con simulaciones (T4.2) y, en iteración 2, con balance por simulación masiva (OPP-010).",
 "okf/plan/ESP-004", ["REQ-022","REQ-023","REQ-024"], "(futuro) apps/server/units, packages/content", ["DEC-005","DEC-012"], ["contenido","unidades"]),
("DEC-017","identidad-oauth","media","multijugador","Identidad con OAuth desde el MVP",
 "Los jugadores inician sesión con Google o Discord desde la iteración 1. No hay contraseñas propias ni modo invitado. En el entorno de test existe un proveedor de identidad falso para los E2E de dos jugadores; nunca se habilita en producción.",
 "Decisión de Miki (2026-11-07) frente a alias + contraseña con invitados. Evita custodiar contraseñas y liga las unidades compartidas a una identidad estable. Coste: configurar proveedores, dominio y secretos (+1 jornada en T3.1).",
 "okf/plan/ESP-003", ["REQ-038","REQ-071"], "(futuro) apps/server/auth", ["DEC-003","DEC-016"], ["multijugador","seguridad"]),
("DEC-018","bugs-dudosos-corregidos","media","reglas","Corrección de BUG-012, BUG-019 y BUG-021",
 "BUG-012: el alcance de un ataque preparado se mide desde la casilla ACTUAL del atacante. BUG-019: tablas de progresión propias y que sumen 1 (mago corregido, asesino con tabla propia, nueva clase sanador para druida y curandero). BUG-021: daño y VIT enteros en escala ×100 (VIT 2 = 200 PV), redondeo a entero al aplicar cada daño; la interfaz manda: muestra 121 y nunca 1,21; crítico y roce se informan.",
 "Decisión de Miki (2026-11-07). En BUG-012 Miki prefiere la corrección a conservar el comportamiento original (recomendación descartada). Los enteros además eliminan problemas de coma flotante y facilitan el determinismo.",
 "okf/juego/ANA-011", ["REQ-004","REQ-007","REQ-014","REQ-064"], "(futuro) packages/rules-core, packages/content", ["DEC-007","DEC-008"], ["reglas"]),
("DEC-019","pixel-art-ia","media","estrategia","Arte pixel art generado con IA desde la iteración 1",
 "La iteración 1 incluye un carril de arte: hoja de estilo pixel art aprobada por Miki y producción con IA (pipeline de generación y curado como en su otro juego) de tiles de terreno, sprites por clase y bando, iconos y piezas de interfaz, con biblioteca y manifiesto versionados.",
 "Decisión de Miki (2026-11-07) frente a placeholders geométricos o un pack CC0. Da identidad visual desde el principio y alimenta el editor (sprites e iconos elegibles). Coste: un carril paralelo de ~6 jornadas; requiere aprobar la hoja de estilo antes de producir en serie.",
 "okf/plan/ESP-003", ["REQ-065","REQ-022"], "(futuro) assets/, content/art-manifest.json", ["DEC-011","DEC-012","DEC-020"], ["estrategia","assets"]),
("DEC-020","vista-2d","alta","estrategia","Vista 2D: cenital en el MVP, isométrica después y nunca 3D",
 "El juego es 2D y no tendrá versión 3D en ningún caso. El MVP usa vista cenital ortogonal con sprites sencillos (pixel art, DEC-019). La vista final objetivo es 2D isométrica y puede llegar después del MVP. Las reglas, el protocolo y los mapas trabajan siempre sobre la rejilla ortogonal lógica (DEC-010); la proyección isométrica es solo de presentación en el cliente.",
 "Decisión de Miki (2026-11-15) al aprobar DEC-011. Cerrar el 3D evita reabrir el motor jPCT o cambiar de pila; separar rejilla lógica y proyección permite pasar a isométrica sin tocar reglas, servidor ni mapas (Phaser 4 y Tiled soportan isométrico). Los sprites isométricos exigirán una segunda tanda de arte.",
 "okf/plan/ESP-002, ESP-003", ["REQ-060","REQ-065","REQ-070"], "(futuro) apps/client (render del tablero)", ["DEC-002","DEC-010","DEC-011","DEC-019"], ["estrategia","presentacion"]),
("DEC-021","repositorio-local","media","documentacion","El proyecto vive en el repositorio local GIT",
 "PerfectDay vive como carpeta PerfectDay/ dentro del repositorio local /Users/miki/Desarrollo/GIT (no se crea repositorio propio por ahora). El traslado de los módulos Java a PerfectDay/ y el OKF se registran con un commit local en una rama propia, sin push.",
 "Decisión de Miki (2026-11-15). Regulariza el estado git (los módulos Java aparecían como borrados en sus rutas antiguas). Si el proyecto crece o se publica, podrá extraerse a un repositorio propio con su historial (git subtree split).",
 "okf/acciones/ACC-001", ["REQ-073"], ".gitignore, PerfectDay/", ["DEC-013"], ["documentacion","repositorio"]),
("DEC-022","herramientas-f0","media","tecnologia","Versiones y herramientas del monorepo (F0)",
 "Node 24 LTS (.nvmrc; engines >=24), pnpm 10, TypeScript 6.0 estricto (no 7.0), ESLint 10 + typescript-eslint, Prettier, Vitest 5 (proyectos por paquete), Playwright 1.65 (Chromium), Vite 8 + React 19, Fastify 5, Zod 4. Los paquetes del monorepo se consumen como fuente TypeScript (exports a src/index.ts), sin paso de compilación; el servidor se ejecuta con tsx. Versiones fijadas exactas. La CI (GitHub Actions) vive en la raíz del repositorio y solo se dispara con cambios en PerfectDay/.",
 "TypeScript 7.0 (compilador nativo) aún no es compatible con typescript-eslint (peer <6.1), así que se usa 6.0 hasta que lo sea. Consumir fuentes evita builds intermedios y mantiene el núcleo de reglas compartido sin fricción (DEC-009). tsx en el servidor es suficiente hasta F5, donde se revisará un empaquetado para producción. El filtro por ruta evita que la CI se dispare con los otros proyectos del repositorio (DEC-021). Colyseus no entra en F0: se decide tras el spike de F2 (DEC-002).",
 "okf/plan/ESP-003 (F0)", ["REQ-073","REQ-070","REQ-072"], "package.json, pnpm-workspace.yaml, tsconfig.base.json, eslint.config.js, vitest.config.ts, apps/*, packages/*, ../.github/workflows/perfectday.yml", ["DEC-002","DEC-021"], ["tecnologia"]),
("DEC-023","evidencias-unificadas","media","documentacion","Evidencias de todos los niveles en un único informe",
 "Cada nivel de test deja sus resultados en tests/results/ (unit.json de Vitest, e2e.json del reporter de Playwright) y sus capturas en tests/evidence/<fecha>/<TC>/; tests/run_tests.py es el único que genera tests/results/report.html y agrega los casos OKF, unitarios, E2E y de despliegue. Los títulos de test E2E empiezan por su TC (p. ej. «TC-020 …») y las capturas se toman con la fixture evidencia(page, paso). Un caso sin ejecución (p. ej. Docker parado) se informa como NO EJECUTADO, nunca como PASS.",
 "La regla global de evidencias pide un informe único legible por humanos con las capturas embebidas. Un solo agregador evita dos informes divergentes; el enlace por ID de TC mantiene la trazabilidad TC → HU → REQ.",
 "tests/README.md", ["REQ-072"], "tests/run_tests.py, tests/e2e/evidence.ts, tests/e2e/evidence-reporter.ts, vitest.config.ts", ["DEC-013","DEC-022"], ["documentacion","calidad"]),
("DEC-024","hu-y-tc-generados","media","documentacion","Historias de usuario y casos de test generados",
 "Las HU de la iteración 1 (okf/hu/) y sus casos de test (TC-100..TC-299) se generan desde tools/gen_hu.py y no se editan a mano. Cada REQ de iteración 1 tiene al menos una HU y cada HU al menos un TC de camino feliz y uno de error; los TC quedan en borrador y pendientes de implementación hasta su fase. Hitos: REQ-012 en H1 (T1.6b); REQ-041 se reparte entre H1 (IA en el simulador) y H3 (partida contra IA); crear clases de unidad desde el editor queda en H4. HU-040 agrupa REQ-072..074.",
 "Igual que requisitos y decisiones (DEC-013): un generador garantiza plantillas correctas, cobertura completa y numeración estable, comprobadas por el validador (E10) y TC-008.",
 "okf/hu/INDEX.md", ["REQ-072"], "tools/gen_hu.py, tools/validate_okf.py, tests/run_tests.py", ["DEC-013","DEC-023","DEC-012"], ["documentacion","calidad"]),
("DEC-025","formato-autoria-catalogo","media","contenido","Formato de autoría del catálogo y mapas",
 "El catálogo de autoría (packages/content/data/catalog.json) indexa cada registro por su id con prefijo de tipo (ids nuevos en inglés normalizado, clave original en legacyKey), admite presets reutilizables de forma, impacto y daño con {ref, override}, y marca lo migrado con migration. loadCatalog valida esquema, ids, referencias y coherencia sin lanzar nunca y devuelve el catálogo resuelto (contrato types.ts) con un hash sha256 canónico calculado en TypeScript puro. Las misiones viven en el catálogo de autoría pero fuera del resuelto. Mapas Tiled: tileset embebido con propiedad terrain, capa de tiles terrain y capa de objetos deploy con propiedad side; loadTiledMap lanza TiledMapError y tryLoadTiledMap devuelve un resultado.",
 "Separar autoría (con referencias) y catálogo resuelto (lo que consume rules-core) permite un editor de unidades cómodo sin complicar el núcleo. El hash en TS puro funciona también en el navegador. Tomada por el carril A en F1.",
 "okf/plan/ESP-004", ["REQ-020","REQ-021","REQ-023","REQ-025","REQ-051"], "packages/content/src/{schema,catalog,hash,tiled}.ts, packages/content/data/", ["DEC-005","DEC-010","DEC-022"], ["contenido"]),
("DEC-026","contenido-migrado-valores-nuevos","media","contenido","Valores nuevos introducidos al migrar el contenido",
 "Tablas de progresión nuevas: asesino INI 0.20, ATQ 0.15, resto 0.1083; sanador AM 0.25, RES 0.15, resto 0.10; mago con terciarios a 0.10 para sumar 1. Zonas de despliegue del mapa 10×10 original: bando A columnas 0-2 y bando B columnas 7-9 (el original no tenía zonas). «¡A por ellos!»: p_n = p0·decay^(n−1) con p0 = decay = 0.45 (equivale al original 0.5·p_{n−1}·0.9 con p_0 = 1: 0.45, 0.2025, 0.091).",
 "DEC-018 pide tablas propias que sumen 1, pero no fija los valores; las zonas son necesarias para el despliegue. Valores propuestos por los agentes de F1 y aprobados por Miki el 2026-11-16 (podrán recalibrarse con el balance por simulación).",
 "okf/juego/ANA-006, ANA-002", ["REQ-014","REQ-012","REQ-034"], "packages/content/scripts/migrate/migrate.ts, packages/content/data/catalog.json", ["DEC-018","DEC-007"], ["contenido","balance"]),
("DEC-027","reglas-resolucion-nucleo","media","reglas","Reglas de resolución fijadas en el núcleo",
 "Desempate de la pila por (UT, prioridad, secuencia); el fin de estado tiene prioridad tras su tick; el despliegue intercala bandos. Reaplicar un estado a la misma víctima sustituye la instancia (refresca, no acumula). Cerrar sin actuar cuesta como esperar; atacar o lanzar hechizo cierra la activación; un movimiento normal por activación. Ataque preparado: golpe en inicio + tiempo de activación + preparación, coste combate + preparación sin iniciativa sobre la preparación, objetivo unidad enemiga, se purga si muere el atacante. «¡A por ellos!»: cada éxito da un paso gratuito adyacente; el fallo cuesta el tiempo ya acumulado + coste(22, INI); máximo de intentos por activación. Apoyos solo en combate y hechizos; estados siempre. Las áreas golpean a cualquier unidad salvo al atacante (fuego amigo). Redondeo al entero más cercano, mitades hacia arriba; PV máx = VIT × escala al desplegar. PM insuficientes rechaza la intención (HU-010) en vez de aplicar el fallo (original). Los hechizos se resuelven al instante.",
 "Huecos o ambigüedades del análisis que el núcleo necesitaba cerrar para ser determinista. Propuestas por el carril B en F1 y aprobadas por Miki el 2026-11-16, incluidos el fuego amigo en áreas, los apoyos solo en combate y el rechazo por PM insuficientes.",
 "okf/juego/ANA-002, ANA-004, ANA-005", ["REQ-001","REQ-002","REQ-004","REQ-007","REQ-008","REQ-009","REQ-010","REQ-012"], "packages/rules-core/src/", ["DEC-006","DEC-009","DEC-018","DEC-015"], ["reglas"]),
("DEC-028","ia-heuristica-simulador","media","arquitectura","IA heurística en paquete propio y simulador",
 "La IA vive en packages/ai (la reutilizarán el simulador y el bot del servidor en F3). Genera intenciones candidatas, descarta las que decide() rechaza y las puntúa con evaluadores sumables (atacar al enemigo con menos PV, curar al aliado más herido, dañar con hechizos, acercarse por el camino real con Dijkstra según el coste de terreno, tratando como infranqueable una casilla cuyo coste supera el MOV). simulate() corta como ATASCADA una partida que supera el límite de eventos y devuelve semilla, motivo y hash del registro. apps/sim es la CLI.",
 "La IA no puede hacer trampas porque solo propone intenciones que valida el núcleo (DEC-003). El acercamiento en línea recta del original dejaba partidas bloqueadas por rocas de coste 3 frente a unidades de MOV 2 (6 de 100 en la primera prueba); con Dijkstra, 100/100 terminan. Los evaluadores permiten ampliar la IA (utility/MCTS en iteración 2) sin tocar el protocolo.",
 "okf/plan/ESP-003 (T1.7)", ["REQ-040","REQ-041","REQ-013"], "packages/ai/src/index.ts, packages/ai/src/simulate.ts, apps/sim/src/main.ts", ["DEC-003","DEC-009"], ["arquitectura","ia"]),
("DEC-029","colyseus-confirmado","alta","tecnologia","Colyseus confirmado como servidor de partidas",
 "Tras el spike T2.0 se confirma Colyseus (DEC-002) con versiones exactas @colyseus/core 0.18.28, @colyseus/ws-transport 0.18.5, @colyseus/schema 5.0.48 y @colyseus/sdk 0.18.10 (no el metapaquete colyseus ni colyseus.js). Condiciones: los eventos de dominio viajan por mensajes y el Schema, si se usa, es solo una proyección mínima (DEC-009); validación manual con safeParse de packages/protocol y respuesta rejected (nunca la validación nativa, que desconecta con 4002); resincronización propia por índice de evento, que reenvía también el fin de partida a quien vuelve; la lógica de la partida va separada de la clase Room para testearla sin red; las actualizaciones de Colyseus solo con los E2E de reconexión en verde.",
 "Spike con prototipos reales de ambos (ESP-005): Colyseus 35/40 frente a Nakama 30/40. Los dos ejecutan rules-core y reconectan; Colyseus gana en latencia (0,2-1,5 ms por intención frente a hasta 200 ms por tick), despliegue (1 proceso de ~120 MB frente a Nakama + PostgreSQL) y velocidad de E2E; Nakama gana en cuentas, chat y matchmaker de serie, que se cubrirán con @colyseus/auth y salas propias (T3). La premisa de ESP-001 de que el runtime de Nakama impedía compartir el núcleo resultó falsa. Riesgo: API de Colyseus muy cambiante (28 versiones de 0.18 en 6 meses).",
 "okf/plan/ESP-005", ["REQ-030","REQ-035","REQ-036"], "(F2 T2.2) apps/server, spikes/colyseus/", ["DEC-002","DEC-003","DEC-004","DEC-009"], ["tecnologia","multijugador"]),
("DEC-030","cliente-gameconnection","media","arquitectura","Cliente con transporte intercambiable y tablero Phaser",
 "La interfaz de partida solo conoce GameConnection (getState, subscribe, send con veredicto, close). LocalConnection ejecuta rules-core en el navegador (práctica contra la IA y hot-seat) comprobando el turno igual que el servidor; RemoteConnection habla con la sala Colyseus. La vista nunca calcula reglas: resaltados y objetivos salen de rules-core. Tablero Phaser 4.2.1 que solo redibuja cuando algo cambia, teselas y fichas generadas en código hasta el carril de arte, proyección cenital e isométrica intercambiables (?vista=iso, DEC-020) y Phaser cargado solo al empezar partida. Opciones de desarrollo por query string (modo, semilla en local, anim, ia, rechazar, ejercito, vista) y botones «Jugada de la IA» / «IA juega por mí» cuyas intenciones viajan por la conexión como cualquier otra.",
 "Permite desarrollar y testear la UI sin servidor y conectar después el servidor sin tocar la vista (T2.3 y T2.2 se hicieron en paralelo). Las opciones de desarrollo hacen los E2E deterministas y rápidos. Tomada por el agente de T2.3.",
 "okf/plan/ESP-002 §cliente", ["REQ-060","REQ-061","REQ-064","REQ-070"], "apps/client/src/net/, apps/client/src/board/, apps/client/src/ui/", ["DEC-002","DEC-009","DEC-020","DEC-029"], ["arquitectura","cliente"]),
("DEC-031","sala-partida-colyseus","media","multijugador","Sala de partida: puerto, sesión, abandono, registro y resincronización",
 "Fastify y Colyseus comparten el puerto 2567 (Colyseus atiende /matchmake/* y el WebSocket). MatchSession es la lógica pura de la partida (testeable sin red) y MatchRoom solo el adaptador. Orden de validación: esquema/versión, partida, duplicado por seq (no se reaplica), estado de la sala, NO_ES_TU_UNIDAD, NO_ES_TU_TURNO y rules-core. El abandono (ventana de reconexión expirada o salida voluntaria en partida) es un evento de sala MatchAbandoned dentro del registro, con su reductor en packages/protocol (applyMatchEvents). Resincronización con fromSeq = primer evento que falta; instantánea si hay una posterior; reenvío del fin. Registro JSON por partida con escritura atómica (SQLite en F3); la repetición reejecuta las intenciones y compara evento a evento (CATALOGO_NO_DISPONIBLE, REGISTRO_CORRUPTO). Vertical slice: soldado + arquero por bando en el mapa 10×10. Nombre de jugador saneado y límite de 40 mensajes/s por cliente. En el cliente, la conexión sobrevive al doble montaje de React StrictMode y el token de reconexión se guarda en sessionStorage para volver tras recargar.",
 "Concreta DEC-029 y ESP-002 para el vertical slice. El abandono no es una regla de juego, por eso no entra en rules-core. Tomada por el agente de T2.2 y completada al integrar el cliente (StrictMode provocaba «room is locked»).",
 "okf/plan/ESP-002 §5, ESP-005", ["REQ-030","REQ-035","REQ-036","REQ-039"], "apps/server/src/game-server.ts, apps/server/src/match/, packages/protocol/src/match-events.ts, apps/client/src/net/RemoteConnection.ts, apps/client/src/ui/App.tsx", ["DEC-029","DEC-009","DEC-004"], ["multijugador"]),
("DEC-032","semilla-oculta-clientes","media","reglas","La semilla y el generador no salen del servidor",
 "Instantáneas y eventos se envían a los clientes sin semilla ni estado del generador (redactState, redactEvents de packages/protocol); los clientes replican solo las tiradas ya registradas en los eventos. La coherencia cliente/servidor se compara con publicView (estado sin seed ni rng). Elegir la semilla al crear sala solo se permite con PD_ALLOW_SEED=1 (desarrollo y tests); en producción la elige el servidor y queda en el registro.",
 "Aplicación de DEC-008 detectada al integrar T2.2: la semilla viajaba en MatchCreated y en el estado, lo que permitía a un cliente modificado predecir todas las tiradas, y el creador de sala podía elegirla.",
 "okf/plan/ESP-002", ["REQ-013","REQ-030","REQ-071"], "packages/protocol/src/redact.ts, apps/server/src/match/MatchSession.ts, apps/server/src/match/MatchRoom.ts, apps/server/src/config.ts", ["DEC-008","DEC-003"], ["reglas","seguridad"]),
("DEC-033","cuentas-y-persistencia","media","multijugador","Cuentas OAuth, sesión y persistencia SQLite",
 "OAuth de Google y Discord con arctic 3.7.0 (PKCE); cada proveedor solo se ofrece si tiene credenciales. Sesión: identificador opaco en cookie httpOnly firmada (7 días) y solo su hash en la base de datos. Token de juego HMAC de 5 minutos (GET /me/game-token) que las salas Colyseus verifican en onAuth (NO_AUTENTICADO, YA_EN_PARTIDA). Alias elegido por el jugador, único sin distinguir mayúsculas. Proveedor de identidad falso solo con PD_AUTH_FAKE=1; con NODE_ENV=production el arranque se aborta si está activo o si falta PD_SESSION_SECRET. Persistencia SQLite con node:sqlite (sin módulos nativos) y Drizzle sqlite-proxy; los registros de partida pasan a la tabla matches. Configuración en .env (ver .env.example); desarrollo con compose.dev.yaml.",
 "Concreta DEC-017 sin custodiar contraseñas. node:sqlite evita compilar módulos nativos en la imagen alpine. @colyseus/auth se descartó por depender de Express. Tomada por el agente de F3 (carril S).",
 "okf/plan/ESP-003 (T3.1)", ["REQ-038","REQ-071","REQ-039"], "apps/server/src/auth/, apps/server/src/db/, compose.yaml, compose.dev.yaml, .env.example", ["DEC-017","DEC-031","DEC-022"], ["multijugador","seguridad"]),
("DEC-034","reglas-preparacion-lobby","media","multijugador","Reglas del lobby y de la preparación de partida",
 "Lobby: una sala única creada al arrancar, con salas públicas que esperan rival, jugadores conectados y chat (200 caracteres, máximo 5 mensajes en 10 s). Preparación: el anfitrión acepta implícitamente y el invitado acepta o rechaza; solo el anfitrión elige mapa; tiempos límite por defecto LOBBY 600 s, INVITADO 60 s, EJERCITOS 180 s, MAPA 60 s (al vencer se elige el mapa por defecto), DESPLIEGUE 120 s, LISTOS 60 s (al vencer empieza la partida); el resto de vencimientos y cualquier cancelación devuelven a ambos al lobby y cierran la sala. Ejército: coste por unidad redondeado al entero más cercano; reglas por defecto presupuesto 100, 2-8 unidades, como máximo un héroe (rango ≥ 5; no es obligatorio llevarlo), máximo 3 por clase. Despliegue automático determinista que prioriza el frente y el centro; el despliegue del rival se revela en LISTOS. Bot de IA dentro del servidor con su propio generador derivado de la semilla, sin acceso a las tiradas futuras.",
 "Huecos de REQ-031..034 que había que cerrar para implementar la máquina de estados. Propuestas por el agente de F3; revisadas y aprobadas por Miki el 2026-11-17 sin cambios, tras probarlas jugando en H3 (se aclara que el héroe es opcional, como ya aplicaba el código).",
 "okf/plan/ESP-003 (T3.2, T3.3, T3.5)", ["REQ-031","REQ-032","REQ-033","REQ-034","REQ-037","REQ-040"], "apps/server/src/lobby/, apps/server/src/match/PrepSession.ts, apps/server/src/match/AiBot.ts, packages/protocol/src/army.ts", ["DEC-016","DEC-031","DEC-026"], ["multijugador","reglas"]),
("DEC-035","cliente-f3-conexiones","media","arquitectura","Cliente de F3: conexiones de lobby y preparación",
 "El cliente habla con el lobby y la preparación mediante las interfaces LobbyConnection y PrepConnection, con implementación Colyseus y una falsa en memoria (?falso=1) para desarrollar y testear sin servidor. Al empezar la partida, RemoteConnection reutiliza la misma sala (attach). La vuelta tras recargar es una única reconexión compartida (el token de reconexión es de un solo uso y React StrictMode monta los efectos dos veces) y el registro de combate se reconstruye con el historial de eventos. El coste del ejército se previsualiza con el mismo módulo que usa el servidor (packages/protocol/src/army.ts). La entrada antigua de F2 (nombre sin cuenta) solo aparece si el servidor no expone /auth/providers. E2E con 2 workers y un reintento por la sensibilidad a la carga de los tests con Phaser.",
 "Permitió construir cliente y servidor en paralelo contra el contrato lobby.ts. Los fallos de reconexión (4003) y del registro vacío se detectaron en la integración con el servidor real.",
 "okf/plan/ESP-003 (T3.4)", ["REQ-031","REQ-032","REQ-033","REQ-034","REQ-036","REQ-037","REQ-062","REQ-063","REQ-064"], "apps/client/src/net/, apps/client/src/ui/online/, apps/client/src/game/armyPreview.ts, tests/e2e/playwright.config.ts", ["DEC-030","DEC-031","DEC-033"], ["arquitectura","cliente"]),
]

def render(d):
    did, slug, nivel, area, title, dec, razon, esp, reqs, code, rel, tags = d
    fm = ["---", f"id: {did}", "type: decision", f"title: {json.dumps(title, ensure_ascii=False)}", ("status: vigente" if did in VIGENTES else "status: borrador"),
          f"tags: [decision, {', '.join(tags)}, nivel-{nivel}]", "relations:",
          f"  traces_to: [{', '.join(reqs)}]"]
    if rel:
        fm.append(f"  related: [{', '.join(rel)}]")
    fm.append("---")
    pad = " " * 15
    def field(name, text, width=70):
        w = textwrap.wrap(text, width=width)
        out = [f"{name:<15}{w[0]}"]
        out += [pad + l for l in w[1:]]
        return out
    b = [f"# {did} — {title}", "", "```text",
         f"{'ID:':<15}{did}", f"{'Fecha:':<15}{FECHAS.get(did, FECHA)}", f"{'Nivel:':<15}{nivel}", f"{'Título:':<15}{title}"]
    b += field("Decisión:", dec)
    b += field("Razón:", razon)
    b.append(f"{'Trazabilidad:':<15}Especificación: {esp}")
    b.append(pad + f"Requisitos/HU: {', '.join(reqs)}")
    b.append(pad + f"Código: {code}")
    if rel:
        b.append(f"{'Relacionadas:':<15}" + ", ".join(f"[[{x}]]" for x in rel))
    b.append(f"{'Estado:':<15}" + ESTADOS[did] if did in ESTADOS else f"{'Estado:':<15}" + ("vigente (decidida o confirmada por Miki el 2026-11-07)" if did in DECIDIDAS_07 else "vigente (aprobada por Miki el 2026-11-15)" if did in VIGENTES else "propuesta (pendiente de aprobación de Miki; pasa a vigente al aprobarse)"))
    b.append("```")
    b.append("")
    return "\n".join(fm + [""] + b)

# Decisiones escritas a mano (DEC-036 en adelante, F4): el script no las genera ni las toca, pero el índice las
# incluye leyendo su frontmatter. Área del índice explícita; si falta, la primera etiqueta que sea un área.
AREAS_MANUALES = {"DEC-036": "contenido", "DEC-037": "contenido", "DEC-038": "contenido", "DEC-039": "contenido",
                  "DEC-040": "arquitectura", "DEC-041": "contenido",
                  **{f"DEC-{n:03d}": "ola1" for n in range(42, 48)},
                  **{f"DEC-{n:03d}": "ola2" for n in range(48, 54)},
                  **{f"DEC-{n:03d}": "senda" for n in (*range(54, 75), 80, 81, 82, 83, 85)},
                  **{f"DEC-{n:03d}": "senda-interfaz" for n in (*range(75, 80), 84, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 110, 111, 112, 113, 114, 115, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130)}}
# Orden de las entradas escritas a mano dentro de su área cuando no es el numérico (DEC-053 sustituye a DEC-049).
ORDEN_MANUAL = {"DEC-053": 49.5}
INTRO = 'Todas vigentes: DEC-007 y DEC-014..019 decididas el 2026-11-07; el resto aprobadas por Miki el 2026-11-15 (DEC-012 con «¡A por ellos!» en el MVP; DEC-020 y DEC-021 nuevas); DEC-022..024 tomadas en F0; DEC-025..028 en F1 (DEC-026 y DEC-027 revisadas y aprobadas por Miki el 2026-11-16); DEC-029 tras el spike de F2; DEC-030..032 al cerrar F2; DEC-033..035 en F3 (DEC-034 aprobada por Miki el 2026-11-17). DEC-036..038 propuestas por el carril S de F4 el 2026-11-17, pendientes de revisión de Miki al cerrar H4. DEC-039 y DEC-040 propuestas por el carril C de F4, también pendientes. DEC-041 propuesta el 2026-11-18 a raíz de la prueba de F4 de Miki (historial de publicaciones en el lobby), pendiente. DEC-042..053 nacieron el 2026-11-18 en la rama experimental `perfectday/fable-creatividad` (Olas 1 y 2 del roadmap ESP-007) y pasaron a vigentes ese mismo día al integrarla Miki en la rama principal (DEC-049 sustituida por DEC-053). DEC-054..058 propuestas el 2026-11-18 con el diseño de La Senda (ESP-008 y ESP-009); DEC-055 reescrita y DEC-059..061 propuestas el 2026-11-19 tras sus indicaciones (varios días y noches, luz, descansos de pago, penalizaciones y conversión de UT configurable); todas aprobadas por Miki el 2026-11-19. DEC-065..081 (sin DEC-070, rechazada) nacieron el 2026-11-20 con La Senda v2 (ESP-010, ESP-011 y ESP-012) tras la primera partida de Miki, que las aprobó ese día; DEC-065 sustituye a DEC-055; DEC-074 pasó a vigente el 2026-11-21 al cerrar la ronda 3 (desviaciones aceptadas por Miki) y sustituye a DEC-064; DEC-081 fija cómo se integra v2 (rama de ronda y ronda 1 secuencial). DEC-082 (2026-11-21, decisión de Miki tras el cierre de R1) rebaja los objetivos de calibración del modo de muerte permanente; DEC-083 (2026-11-21, tras el cierre de R2) arregla la estructura (supervivencia de la compañía y plantillas con relleno por presupuesto) en lugar de relajar objetivos. DEC-084 (2026-11-21, ajustes de Miki tras jugar La Senda v2) cambia la disposición de la pantalla de combate común (línea de tiempo y registro a todo el ancho, botonera arriba, tablero más grande, apoyos visibles) y compacta la cabecera de la senda; DEC-085 (el mismo día) permite ajustar en senda.json atributos de unidades del catálogo base solo en La Senda y baja la FUE del asesino. DEC-086 y DEC-087 (2026-12-01, decisiones de Miki) fijan la dirección de arte «Cartucho isométrico» y que el sprite de cuerpo entero identifica a cada unidad, sin retratos por ahora; DEC-088 (el mismo día) quita la cesta del mercado: cada compra se aplica al momento. DEC-089 y DEC-090 (2026-12-02, encargo de Miki) fijan cómo se producen los assets gráficos con ChatGPT (inventario puntuado, pipeline de solicitud, validación y corrección, bando azul derivado del rojo) y el aro de veteranía que marca el rango bajo cada mini; DEC-089 sustituirá a DEC-039 cuando los assets se integren. DEC-091 (2026-12-02, tras aprobar Miki los 86 assets) fija cómo se integran en el cliente, con el arte procedural de respaldo; vigente en la rama experimental hasta que Miki la valide jugando. DEC-092 (2026-12-03, petición de Miki) fija el menú de acciones a la izquierda y lleva los conmutadores al menú «Ajustes» de la partida. DEC-093 (el mismo día, fallo de Miki) hace visible la experiencia ganada en la pantalla de victoria. DEC-094 (2026-12-08, elección de Miki) fija la pantalla de título «mesa de guerra» con el menú resumido de seis entradas. DEC-095..097 (2026-12-08, plan de mejoras aprobado por Miki) llevan la previsión de golpes al núcleo, cambian el núcleo del daño a v2 como conjunto de reglas conmutable (v1 sigue disponible) y añaden el refuerzo diario de los rivales. DEC-098..100 (2026-12-09, ola 3 del plan) muestran la intención enemiga, sincronizan la pantalla con la animación con parte del turno rival y sacan la zona de peligro a la vista. DEC-101..104 (2026-12-09, ola 3.1) ponen la fuente estándar, convierten la línea de tiempo en cola de turnos, impiden que la ventana de la unidad se pierda y recortan las cifras imposibles; DEC-110..115 y DEC-117 (2026-12-09, ola 4) rediseñan la nueva senda, comparten la crónica como web y explican marcha, día perfecto, relevo, puntuación, reto, puzles y reglas de La Senda (DEC-116 sin usar). DEC-118 y DEC-119 (2026-12-10, decisión de Miki) triplican el tamaño de los actos de La Senda y crean la base de encuentros por tono. DEC-120..122 (2026-12-10, ola 5) pulen la presentación del combate, compactan la batalla de La Senda con la cámara en la zona útil y hacen que la intención enemiga cuente lo que resuelve la pila antes del turno del rival. DEC-123..127 (2026-12-10, ola 7) alargan los actos a 12 etapas, limitan las curaciones por acto (qué cuenta, pendiente de Miki), reajustan el balance (vitFactor pendiente de Miki), reescalan los objetivos de calibración (pendiente de Miki) y bajan la FUE del asesino. DEC-128 y DEC-129 (2026-12-10, ola 6) anuncian la recompensa, el riesgo y la participación de la batalla, y explican el combate sin jerga con un tutorial de ocho lecciones. DEC-130 (2026-12-10, corrección de Miki) sustituye a DEC-119: encrucijadas (30, decisión importante, vista propia) y encuentros (15, castigo nocturno, widget) son eventos distintos.'


def manuales(generated, areas_validas):
    """(id, slug, nivel, área, título, estado, relacionadas) de las decisiones escritas a mano, por id."""
    import yaml  # PyYAML: ya lo exige tools/validate_okf.py
    out = []
    for f in sorted(os.listdir(OUT)):
        m = re.match(r"(DEC-\d{3})-(.*)\.md$", f)
        if not m or m.group(1) in generated:
            continue
        text = open(os.path.join(OUT, f), encoding="utf-8").read()
        fm = yaml.safe_load(re.match(r"^---\n(.*?)\n---\n", text, re.S).group(1))
        tags = fm.get("tags") or []
        nivel = next((t[len("nivel-"):] for t in tags if str(t).startswith("nivel-")), "media")
        area = AREAS_MANUALES.get(fm["id"]) or next((t for t in tags if t in areas_validas), "contenido")
        rels = fm.get("relations") or {}
        rel = rels.get("related") or []
        out.append((fm["id"], m.group(2), nivel, area, fm["title"], fm.get("status"), rel, rels.get("supersedes") or []))
    return out


def main():
    # Solo se borran las decisiones que genera este script: las posteriores escritas a mano (DEC-036 en adelante,
    # F4) no se tocan.
    generated = {d[0] for d in D}
    for f in os.listdir(OUT):
        if re.match(r"DEC-\d{3}-.*\.md$", f) and f[:7] in generated:
            os.remove(os.path.join(OUT, f))
    for d in D:
        with open(os.path.join(OUT, f"{d[0]}-{d[1]}.md"), "w", encoding="utf-8") as fh:
            fh.write(render(d))
    areas = {}
    for d in D:
        areas.setdefault(d[3], []).append(d)
    names = {"estrategia": "Estrategia y alcance", "tecnologia": "Tecnología", "arquitectura": "Arquitectura",
             "multijugador": "Multijugador", "reglas": "Reglas de juego", "contenido": "Contenido y unidades",
             "mapas": "Mapas", "documentacion": "Documentación y repositorio",
             "ola1": "Ola 1 del roadmap (rama experimental `perfectday/fable-creatividad`, ESP-007)",
             "ola2": "Ola 2 del roadmap (rama experimental `perfectday/fable-creatividad`, ESP-007)",
             "senda": "La Senda, modo roguelite (Ola 3 del roadmap; v1: ESP-008 y ESP-009; v2: ESP-010 y ESP-012)",
             "senda-interfaz": "La Senda v2: interfaz (ESP-011)"}
    idx = ["---", "id: DEC-INDEX", "type: indice", "title: Registro de decisiones", "status: vigente",
           "tags: [indice, decisiones]", "relations:", "  related: [OKF-INDEX]", "---", "",
           "# Registro de decisiones de PerfectDay", "",
           "Raíz del árbol de decisiones. Formato y reglas: decisión + razón + trazabilidad; una decisión que cambia se sustituye (no se borra).",
           INTRO, ""]
    extra = manuales(generated, names)
    extra.sort(key=lambda e: ORDEN_MANUAL.get(e[0], int(e[0][4:])))
    for a in ["estrategia", "tecnologia", "arquitectura", "multijugador", "reglas", "contenido", "ola1", "ola2", "senda", "senda-interfaz",
              "mapas", "documentacion"]:
        extra_a = [e for e in extra if e[3] == a]
        if a not in areas and not extra_a: continue
        idx.append(f"## {names[a]}")
        idx.append("")
        for d in areas.get(a, []):
            idx.append(f"- [{d[0]} — {d[4]}]({d[0]}-{d[1]}.md) · nivel {d[2]} · {'vigente' if d[0] in VIGENTES else 'propuesta'}")
        for e in extra_a:
            por = [x[0] for x in extra if e[0] in x[7]]
            estado = ("vigente" if e[5] == "vigente" else
                      ("sustituida por " + ", ".join(por) if por else "sustituida") if e[5] == "sustituida" else "propuesta")
            idx.append(f"- [{e[0]} — {e[4]}]({e[0]}-{e[1]}.md) · nivel {e[2]} · {estado}")
        idx.append("")
    idx += ["## Grafo", "", "```mermaid", "graph LR"]
    for d in D:
        for r in d[10]:
            idx.append(f"  {d[0].replace('-', '')}[{d[0]}] --- {r.replace('-', '')}[{r}]")
    for e in extra:
        for r in e[6]:
            idx.append(f"  {e[0].replace('-', '')}[{e[0]}] --- {r.replace('-', '')}[{r}]")
    idx += ["```", ""]
    with open(os.path.join(OUT, "INDEX.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(idx))
    print(f"{len(D)} decisiones generadas; {len(extra)} escritas a mano incluidas en el índice")

if __name__ == "__main__":
    main()
