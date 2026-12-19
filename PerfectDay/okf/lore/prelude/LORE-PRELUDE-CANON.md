---
id: LORE-PRELUDE-CANON
type: doc
title: "Canon de Prelude (copia): nombres, lugares, personajes"
status: vigente
tags: [lore, prelude, canon, copia]
relations:
  related: [LORE-001]
---

> Copia literal del 2026-12-16 de `EntornoDesarrolloVideojuegos/docs/capitulo1/01-canon.md` (proyecto Prelude). Fuente de trasfondo de PerfectDay ([[DEC-131]]); no se edita aquí: si Prelude cambia, se vuelve a copiar. Único cambio sobre el original: sus enlaces `[[ID]]` se han pasado a texto «ID (Prelude)», porque son identificadores del proyecto Prelude y aquí chocarían con los de PerfectDay. Cómo lo usa La Senda: [[LORE-001]].

# Canon del capítulo 1 («Prelude»)

Fuente única de nombres e identificadores del capítulo 1. Todo documento de `docs/capitulo1/`
usa estos nombres; si uno cambia, cambia aquí primero. Estado: **borrador pendiente de
aprobación de Miki** (todo nombre es propuesta).

## 1. Marco

| Elemento | Canon |
|---|---|
| Género | Blobber en primera persona por casillas (Might and Magic III/Xeen, Legends of Amberland), combate por turnos continuos sobre el mapa (DEC-023 (Prelude)) |
| Premisa | **Isekai oscuro**: cinco personas de nuestro mundo mueren a la vez y despiertan convocadas en otro mundo |
| Estudio | Open Ingenius Game Division |
| Título del juego | Provisional, por decidir por Miki (los documentos usan «el juego») |
| Capítulo 1 | «Prelude — Las Ánimas de Grisvalle» (título de trabajo) |
| Mundo | **Velmora** |
| Región del capítulo | **La Marca de Grisvalle**, valle fronterizo gris y frío bajo los Dientes de Grisvalle |
| Motivo visual del isekai | El **azul ánima**: el único color saturado y frío del mundo, ligado a la convocatoria y a las almas |
| Party | 5 **Convocados** (mismo tamaño que el escenario calibrado `balance_final`, para no reabrir el balance — DEC-114 (Prelude)). Humanos de la Tierra: no eligen raza |

## 2. Lugares e identificadores de mapa

| Lugar | Tipo | id de mapa (propuesto) | Notas |
|---|---|---|---|
| La Marca de Grisvalle | Mundo exterior | `cap1_grisvalle` | Mapa exterior único |
| El Círculo de las Ánimas | Hito exterior | (en `cap1_grisvalle`) | Círculo de piedras donde despiertan los Convocados; punto de inicio |
| **Vado Ceniza** | Aldea 1 (asolada) | (asentamiento en `cap1_grisvalle`) | Aldea del vado del río Ceniza; centro del acto I |
| Capilla de Santa Irsa | Templo de Vado Ceniza | — | Su cripta es la dungeon de historia de la aldea |
| **Cripta de Santa Irsa** | Dungeon de historia (aldea) | `cap1_cripta_irsa` | 1 planta |
| **Piedralba** | Aldea 2 (minera) | (asentamiento en `cap1_grisvalle`) | Al pie de los Dientes de Grisvalle |
| Mina Honda de Piedralba | Dungeon opcional | `cap1_mina_honda` | 1 planta; hormigas |
| **Castillo de Torrenegra** | Castillo | `cap1_torrenegra_p1`, `cap1_torrenegra_p2` | Patio y salón / torre del barón |
| **Mazmorras de Torrenegra** | Dungeon de historia (castillo) | `cap1_mazmorras_torrenegra` | Cárceles + catacumbas |
| **Bosque de Espinahonda** | Bosque | (zona de `cap1_grisvalle`) | Corrompido por una grieta; demonios menores, lobos, arañas |
| Altar de la Grieta | Hito del bosque | — | Origen de los demonios menores del bosque |
| **El Nido de Madre Seda** | Dungeon 1 | `cap1_nido_seda_n1`, `cap1_nido_seda_n2` | Cuevas tejidas; jefe Madre Seda + Grikk |
| **Dientes de Grisvalle** | Montaña | (zona de `cap1_grisvalle`) | Orcos y lobos; paso de montaña |
| Campamento de Colmillo Roto | Hito de montaña | — | Campamento orco (opcional) |
| **Sepulcro de Ossaria** | Dungeon 2 (final) | `cap1_sepulcro_n1`..`n3` | 3 plantas; jefe Vaelor |
| Río Ceniza | Río | — | Cruza el valle de norte a sur; se cruza por el vado de la aldea y el Puente del Molinero |
| Puente del Molinero | Hito | — | Puente con molino |
| Torre del Vigía caída | Ruina | — | Hito opcional con lore |
| Camino Real | Camino | — | Une Vado Ceniza, Torrenegra y Piedralba |

## 3. Personajes (NPC)

| id (propuesto) | Nombre | Lugar | Función |
|---|---|---|---|
| `ysolde` | Hermana Ysolde | Vado Ceniza (capilla) | La **Convocadora**: sacerdotisa moribunda que hizo el ritual con una página robada de un grimorio. Dadora de la misión principal del acto I |
| `regidor_brun` | Regidor Tomás Brun | Vado Ceniza | Autoridad de la aldea |
| `hal` | Hal Mediabarba | Vado Ceniza | Posadero de «El Farol Ahogado» |
| `dunna` | Dunna Martillo | Vado Ceniza | Herrera (armas) |
| `pell` | Pell el Buhonero | Vado Ceniza | Objetos |
| `hilda` | Capataz Hilda Grava | Piedralba | Autoridad minera |
| `ottar` | Ottar Cotademalla | Piedralba | Armero (armaduras) |
| `ruda` | Madre Ruda | Piedralba | Alquimista (objetos/pociones) |
| `cedric` | Sir Cedric Albor | Itinerante → Torrenegra | Heraldo del barón; trae «la llamada» |
| `baron_vane` | Barón Aldric Vane | Torrenegra | Señor de la Marca |
| `orlen` | Maese Orlen | Torrenegra | Sabio de la corte; informante de Vaelor (giro del acto II) |

### 3.1 NPC de casas y servicios (de CAP1-MAPA (Prelude) §5)

Se ven solo como retrato e ilustración de fachada; se habla con ellos por la puerta (DEC-115 (Prelude)).

| id (propuesto) | Nombre | Lugar | Función |
|---|---|---|---|
| `viuda_marla` | Marla la Viuda | Vado Ceniza, casa 1 | Rumor de la cripta; pista de las losas de gas |
| `nino_tobi` | Tobi | Vado Ceniza, casa 2 | Misión «El perro de Tobi» |
| `molinera_ines` | Inés la Molinera | Vado Ceniza, casa 3 | Misión «El Puente del Molinero» |
| `lenador_bram` | Bram el Leñador | Vado Ceniza, casa 4 | Pista del Altar de la Grieta; leña y antorchas |
| `abuela_sena` | Abuela Sena | Vado Ceniza, casa 5 | Leyenda de Santa Irsa y de «los que vinieron de lejos» |
| `guardia_rolf` | Rolf | Vado Ceniza, casa 6 | Puesto de guardia del vado (bloqueo del acto I) |
| `posadera_greta` | Greta | Piedralba, La Veta | Posadera |
| `herrero_kurt` | Kurt | Piedralba, Fragua de la Veta | Herrero (armas) |
| `minero_osk` | Osk | Piedralba, casa 1 | Misión «Cabezas de orco» |
| `cazadora_lys` | Lys | Piedralba, casa 2 | Pista del paso seguro de los Dientes |
| `viejo_pert` | Viejo Pert | Piedralba, casa 3 | Lore del Sepulcro de Ossaria |
| `hermanos_vik` | Los gemelos Vik | Piedralba, casa 4 | Apuesta de diálogo; amuleto de suerte |
| `armero_castillo_hugh` | Hugh | Torrenegra, armería | Armas y armaduras superiores |
| `capellan_aldo` | Capellán Aldo | Torrenegra, capilla castrense | Templo |
| `maestra_brisa` | Maestra Brisa | Torrenegra, patio del maestro de armas | Entrenamiento |

## 4. Jefes y enemigos con nombre

| id (propuesto) | Nombre | Rol |
|---|---|---|
| `madre_seda` + `grikk` | **Madre Seda**, reina araña gigante, montada por **Grikk Ojoseda**, chamán goblin | Jefe de zona 1 (Nido de Madre Seda) |
| `vaelor` | **Vaelor el Desenterrado**, nigromante | Jefe de zona 2 y mal mayor del capítulo (Sepulcro de Ossaria). Giro: fue un Convocado hace trescientos años |
| `parroco_hueco` | El Párroco Hueco | Minijefe del acto I (Cripta de Santa Irsa); la «primera victoria» |
| `carcelero_mudo` | El Carcelero Mudo | Minijefe de las Mazmorras de Torrenegra |
| `colmillo_roto` | Colmillo Roto | Jefe orco opcional |
| `alfa_ceniciento` | El Alfa Ceniciento | Lobo alfa opcional |
| `matriarca` | La Matriarca | Reina hormiga opcional (Mina Honda) |

## 5. Estructura en tres actos (resumen; detalle en 06-historia-capitulo-1)

1. **Prólogo**: muerte en la Tierra → despertar en el Círculo de las Ánimas → primer combate → Vado Ceniza.
2. **Acto I — La aldea asolada**: los muertos salen de noche de la Cripta de Santa Irsa → primera victoria (Párroco Hueco).
3. **Acto II — La llamada de Torrenegra**: Sir Cedric convoca a los héroes → el barón encarga abrir el Bosque de Espinahonda → Madre Seda y Grikk (jefe 1) → pista del sello de Vaelor → Mazmorras de Torrenegra (Orlen, el Carcelero Mudo).
4. **Acto III — El mal mayor**: Dientes de Grisvalle → Sepulcro de Ossaria → Vaelor (jefe 2) → revelación («no sois los primeros») → epílogo y gancho del capítulo 2.
