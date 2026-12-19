---
id: LORE-PRELUDE-HISTORIA
type: doc
title: "Historia del capítulo 1 de Prelude (copia)"
status: vigente
tags: [lore, prelude, historia, copia]
relations:
  related: [LORE-001]
---

> Copia literal del 2026-12-16 de `EntornoDesarrolloVideojuegos/docs/capitulo1/06-historia-capitulo-1.md` (proyecto Prelude). Fuente de trasfondo de PerfectDay ([[DEC-131]]); no se edita aquí: si Prelude cambia, se vuelve a copiar. Único cambio sobre el original: sus enlaces `[[ID]]` se han pasado a texto «ID (Prelude)», porque son identificadores del proyecto Prelude y aquí chocarían con los de PerfectDay. Cómo lo usa La Senda: [[LORE-001]].

# Prototipo de historia del capítulo 1

Esquema narrativo del capítulo 1: premisa, actos, beats, misiones, NPC y puntos clave del
mapa. **No contiene diálogos completos**, solo su intención. Los nombres e identificadores
salen de CAP1-CANON (Prelude). Los cambios que se proponen sobre el canon van marcados con
**[CAMBIO PROPUESTO]**. Estado: borrador pendiente de aprobación de Miki.

Tono: isekai oscuro de espada y brujería. Seco y sin épica gratuita: la Marca de Grisvalle es
un valle pobre, frío y cansado, y los Convocados no son elegidos de nadie, sino un recurso
desesperado. Humor negro de taberna como respiro (Hal Mediabarba, Pell el Buhonero, los
propios Convocados comentando lo absurdo de su situación).

---

## 1. Premisa isekai

### 1.1 El suceso en la Tierra

Cinco desconocidos coinciden en el mismo vagón del último tren de la noche. Un apagón, un
chirrido de frenos y un fulgor azul que nadie más ve. El tren descarrila: mueren los cinco a
la vez. Eso es todo lo que recuerdan con claridad; el resto (nombres de familiares, la cara de
sus casas) se les va borrando a lo largo del capítulo, y ese olvido es el primer síntoma de lo
que les hizo la convocatoria.

### 1.2 Por qué fueron convocados

- **La Hermana Ysolde**, última sacerdotisa de la Capilla de Santa Irsa, ve cómo los muertos
  salen cada noche de la cripta y cómo la ayuda del barón no llega.
- Un buhonero (Pell, sin saber lo que vendía) le cambió por pan una **página arrancada de un
  grimorio**: un rito para «llamar ánimas de más allá del velo para que sirvan».
- Ysolde lo ejecuta en el Círculo de las Ánimas pagando con su propia vida, que se le va
  apagando durante el capítulo. Cree haber llamado a santos. Ha llamado a cinco pasajeros.
- **El grimorio es de Vaelor el Desenterrado.** El rito es el mismo con el que, hace
  trescientos años, otro sacerdote convocó a Vaelor. Ni Ysolde ni los Convocados lo saben.

### 1.3 Qué saben y qué no

| Saben | No saben |
|---|---|
| Que murieron en la Tierra y que esto no es un sueño | Que el rito viene del grimorio de Vaelor |
| Que una sacerdotisa los llamó para salvar la aldea | Que otros fueron convocados antes que ellos |
| Que entienden el idioma de Velmora sin haberlo aprendido | Que su memoria de la Tierra se está borrando por el rito |
| Que el azul ánima que ven en ciertos objetos «les llama» | Que Vaelor los percibe desde el primer día |

### 1.4 Vidas anteriores (opciones de la creación de party)

En la creación de party, cada Convocado elige una **vida anterior**. Da sabor narrativo
(líneas de diálogo propias en algunos beats) y, a decidir por Miki, un pequeño rasgo de
inicio. No sustituye a la senda de combate. Propuestas:

| id | Vida anterior | Gancho narrativo |
|---|---|---|
| `vida_enfermera` | Enfermera de urgencias | Reconoce que los muertos de la cripta «no están muertos del todo»; línea propia con Ysolde moribunda |
| `vida_bombero` | Bombero | No soporta ver arder la aldea; línea propia en el ataque nocturno del acto I |
| `vida_programadora` | Programadora | Ve los sellos del grimorio como «código»; ayuda a leer las notas de Orlen |
| `vida_historiador` | Profesor de historia | Reconoce el patrón feudal de Torrenegra; sospecha antes que nadie de Maese Orlen |
| `vida_cocinera` | Cocinera de un bar de carretera | Humor de taberna; rumores extra con Hal Mediabarba |
| `vida_mensajero` | Mensajero en bicicleta | Conoce los atajos; comenta las rutas del Camino Real |
| `vida_opositora` | Opositora a notarías | Lee los contratos y sellos del barón; línea propia en la audiencia |
| `vida_vigilante` | Vigilante de seguridad nocturno | Insomne; percibe primero al Carcelero Mudo |

---

## 2. Estructura y progresión

```mermaid
flowchart TD
    P[Prólogo: el tren y el Círculo de las Ánimas] --> A1[Acto I: Vado Ceniza asolada]
    A1 --> V1{{Primera victoria: el Párroco Hueco}}
    V1 --> A2[Acto II: la llamada de Torrenegra]
    A2 --> J1{{Jefe 1: Madre Seda y Grikk Ojoseda}}
    J1 --> M[Mazmorras de Torrenegra: Orlen y el Carcelero Mudo]
    M --> A3[Acto III: Dientes de Grisvalle]
    A3 --> J2{{Jefe 2: Vaelor el Desenterrado}}
    J2 --> E[Epílogo y gancho del capítulo 2]
    A1 -.opcional.-> S1[Secundarias de Vado Ceniza y del bosque]
    A2 -.opcional.-> S2[Secundarias de Piedralba y la Mina Honda]
    A3 -.opcional.-> S3[Colmillo Roto y el Alfa Ceniciento]
```

| Tramo | Duración estimada (principal) | Con secundarias |
|---|---|---|
| Prólogo | 0:10-0:15 | 0:15 |
| Acto I | 0:50-1:00 | 1:15-1:30 |
| Acto II | 1:15-1:30 | 2:00-2:15 |
| Acto III | 1:00-1:15 | 1:15-1:30 |
| Epílogo | 0:05 | 0:05 |
| **Total** | **3:20-4:05** | **4:50-5:35** |

El objetivo de 4-6 h se cumple con una partida normal que hace la mitad de las secundarias.

---

## 3. Prólogo — «El último tren»

**Objetivo:** presentar la premisa, enseñar a moverse y llevar a la party a Vado Ceniza.
**Lugar:** `cap1_grisvalle` (Círculo de las Ánimas → camino a Vado Ceniza).
**NPC:** Hermana Ysolde.

| Beat | Qué pasa | Flag propuesto |
|---|---|---|
| B-01 | Intro: el vagón, el apagón, el fulgor azul (pantallas de texto con ilustración provisional) | — |
| B-02 | Creación de party: cinco Convocados, nombre, retrato, vida anterior y senda | `cap1_party_creada` |
| B-03 | Despertar en el Círculo de las Ánimas. Ysolde, de rodillas y sangrando, los recibe: «Os pedí santos». Tutorial de movimiento | `cap1_despertar` |
| B-04 | Ysolde se desmaya y los aldeanos se la llevan; una nota indica el camino a la aldea | `cap1_ysolde_herida` |
| B-05 | Primer combate (tutorial): dos esqueletos salidos de la tierra junto al círculo | — |
| B-06 | Llegada a Vado Ceniza: tarjeta de capítulo «Capítulo 1 — Las Ánimas de Grisvalle» | `cap1_llegada_vado` |

---

## 4. Acto I — «La aldea asolada»

**Objetivo:** que los Convocados se ganen la confianza de Vado Ceniza y logren su **primera
victoria** cerrando el mal de la cripta.
**Lugares:** Vado Ceniza, Capilla de Santa Irsa, `cap1_cripta_irsa`, Bosque de Espinahonda
(lindero), Puente del Molinero.
**NPC:** Hermana Ysolde, Regidor Tomás Brun, Hal Mediabarba, Dunna Martillo, Pell el Buhonero.

| Beat | Qué pasa | Flag propuesto |
|---|---|---|
| B-07 | El Regidor Brun desconfía: «Cinco forasteros salidos de un círculo de piedras. Qué podría salir mal». Abre la aldea: posada, herrería, buhonero | `cap1_regidor_conocido` |
| B-08 | Casas estilo Xeen: los vecinos hablan desde la puerta. Rumores de los muertos que salen de la capilla y de los lobos que se llevan el ganado | — |
| B-09 | Ysolde, en el camastro de la capilla, explica el rito (sin decir de dónde salió la página) y pide sellar la cripta | `cap1_mision_cripta` |
| B-10 | Ataque nocturno: esqueletos en las calles de Vado Ceniza (encuentro scriptado al primer descanso en la posada) | `cap1_noche_asedio` |
| B-11 | Descenso a la Cripta de Santa Irsa: esqueletos, osarios, la tumba profanada de la santa | `cap1_cripta_entrada` |
| B-12 | **Primera victoria**: el Párroco Hueco, antiguo párroco reanimado que «sigue dando misa» a los muertos | `cap1_parroco_derrotado` |
| B-13 | En el altar de la cripta, un sello de azul ánima con la marca de una calavera coronada (la marca de Vaelor). Los Convocados sienten que «les mira» | `cap1_marca_vaelor_vista` |
| B-14 | Vuelta a la aldea: celebración en El Farol Ahogado; Ysolde, más débil, bendice a la party | `cap1_acto1_cerrado` |

**Encuentros clave:** esqueletos (prólogo y cripta), goblins del Camino Real, lobos del
lindero del bosque, el Párroco Hueco.

---

## 5. Acto II — «La llamada de Torrenegra»

**Objetivo:** la noticia de la primera victoria llega al castillo; el barón llama a los
héroes y les encarga abrir el bosque. Allí cae el primer jefe y aparece la pista que lleva al
mal mayor, que alguien en el propio castillo ha estado encubriendo.
**Lugares:** Camino Real, `cap1_torrenegra_p1`, `cap1_torrenegra_p2`, Bosque de Espinahonda,
Altar de la Grieta, `cap1_nido_seda_n1`, `cap1_nido_seda_n2`, `cap1_mazmorras_torrenegra`,
Piedralba (opcional en este acto).
**NPC:** Sir Cedric Albor, Barón Aldric Vane, Maese Orlen, Capataz Hilda Grava (opcional).

| Beat | Qué pasa | Flag propuesto |
|---|---|---|
| B-15 | **La llamada**: Sir Cedric llega a Vado Ceniza con el sello del barón: «Su señoría desea conocer a quienes matan muertos» | `cap1_llamada_castillo` |
| B-16 | Viaje por el Camino Real; emboscada goblin en el paso del Puente del Molinero | — |
| B-17 | Audiencia con el Barón Aldric Vane en el salón de Torrenegra. Maese Orlen se interesa demasiado por «cómo llegasteis» | `cap1_audiencia_baron` |
| B-18 | Encargo: las arañas y los goblins han cortado la ruta del Bosque de Espinahonda; ninguna patrulla vuelve | `cap1_mision_bosque` |
| B-19 | El Bosque de Espinahonda: demonios menores salidos de la grieta, lobos, arañas. En el Altar de la Grieta, restos de un ritual reciente | `cap1_altar_grieta_visto` |
| B-20 | El Nido de Madre Seda: dos niveles de cuevas tejidas, capullos con soldados del barón dentro (algunos vivos: rescate opcional) | `cap1_nido_entrada` |
| B-21 | **Jefe 1**: Madre Seda montada por Grikk Ojoseda. Grikk dirige a la reina con un collar que brilla en azul ánima | `cap1_madre_seda_derrotada` |
| B-22 | En el cuerpo de Grikk: una carta sellada con la calavera coronada, dirigida «al amigo del castillo» | `cap1_carta_grikk` |
| B-23 | Vuelta a Torrenegra: Maese Orlen ha desaparecido. Los guardias dicen que bajó a las mazmorras «a interrogar a un preso» | `cap1_orlen_desaparecido` |
| B-24 | Mazmorras de Torrenegra: celdas abiertas, presos reanimados, catacumbas bajo el castillo | `cap1_mazmorras_entrada` |
| B-25 | Minijefe: el Carcelero Mudo, todavía con las llaves al cinto | `cap1_carcelero_derrotado` |
| B-26 | Orlen, acorralado en la cripta del castillo, confiesa: vendió informes a Vaelor a cambio de la promesa de vivir para siempre. Revela el Sepulcro de Ossaria. Muere o se entrega (elección de la party) | `cap1_orlen_confeso`, `cap1_orlen_perdonado` u `cap1_orlen_ejecutado` |

**Encuentros clave:** goblins (emboscada y Nido), arañas, demonios menores del bosque,
lobos, esqueletos y fantasmas de las mazmorras, el Carcelero Mudo, **Madre Seda y Grikk
Ojoseda**.

---

## 6. Acto III — «El mal mayor»

**Objetivo:** subir a los Dientes de Grisvalle, entrar en el Sepulcro de Ossaria y acabar
con Vaelor.
**Lugares:** Dientes de Grisvalle, Campamento de Colmillo Roto (opcional), Torre del Vigía
caída (opcional), `cap1_sepulcro_n1`, `cap1_sepulcro_n2`, `cap1_sepulcro_n3`.
**NPC:** Barón Aldric Vane, Hermana Ysolde (a distancia: visión), Capataz Hilda Grava.

| Beat | Qué pasa | Flag propuesto |
|---|---|---|
| B-27 | El barón abre el paso de montaña y entrega la llave del portón del Sepulcro (que Orlen guardaba) | `cap1_llave_sepulcro` |
| B-28 | Los Dientes de Grisvalle: orcos y lobos. Los orcos huyen de algo que baja de la montaña | — |
| B-29 | Sepulcro de Ossaria, nivel 1: osarios, esqueletos, trampas | `cap1_sepulcro_n1` |
| B-30 | Nivel 2: fantasmas; murales que cuentan la llegada de «un hombre que cayó del cielo azul» hace trescientos años | `cap1_murales_vistos` |
| B-31 | Visión: Ysolde muere en Vado Ceniza y su ánima se despide de la party. El azul ánima se apaga un instante | `cap1_ysolde_muerta` |
| B-32 | Nivel 3: el santuario de Vaelor, con almas atrapadas en vasijas de azul ánima | `cap1_santuario` |
| B-33 | **Jefe 2**: Vaelor el Desenterrado | `cap1_vaelor_derrotado` |
| B-34 | Revelación (ver §8) | `cap1_revelacion` |

**Encuentros clave:** orcos, lobos, esqueletos, fantasmas y **Vaelor**.

---

## 7. Epílogo — «Lo que queda de la Tierra»

| Beat | Qué pasa | Flag propuesto |
|---|---|---|
| B-35 | Vuelta a Torrenegra. El barón los nombra Guardianes de la Marca (título; no hay recompensa material grande, el valle es pobre) | `cap1_guardianes` |
| B-36 | Una noche en El Farol Ahogado: los Convocados ya no recuerdan el nombre de la estación del tren. Gancho del capítulo 2 | `cap1_completado` |
| B-37 | Resumen del capítulo (tiempo, combates, misiones) y créditos | — |

---

## 8. Revelación final y gancho del capítulo 2

- Vaelor, moribundo, habla en un idioma que solo los Convocados entienden: un idioma de la
  Tierra. **Fue un Convocado hace trescientos años**, llamado por otro sacerdote desesperado
  con el mismo rito. Cuando olvidó la Tierra entera, dejó de tener motivo para no hacer daño.
- Su última frase: **«No sois los primeros. Y el que os llamó a vosotros tampoco fue
  Ysolde.»** El rito necesita un ancla al otro lado: alguien más ha estado abriendo el velo.
- **Gancho del capítulo 2:** hay otros Convocados en Velmora, de otras épocas, y no todos
  han olvidado. El olvido de los cinco avanza y la única pista es un segundo sello de azul
  ánima, más allá de la Marca de Grisvalle.

---

## 9. Misiones

Mecánica soportada hoy (DEC-116 (Prelude), verificado en `framework/story/`):

- Objetivos de misión: `kill`, `collect`, `talk`, `reach`, `flag` (`quest_log.gd`, `record_event`).
- Condiciones de diálogo: `flag`, `not_flag`, `has_item`, `gold_at_least`, `quest_not_started`,
  `quest_active`, `quest_objectives_complete`, `quest_completed`.
- Acciones de diálogo: `set_flag`, `clear_flag`, `give_item`, `take_item`, `give_gold`,
  `take_gold`, `start_quest`, `complete_quest`, `open_shop`.

**Lo que la historia necesita y hoy no existe** (va a la hoja de ruta): acción de diálogo
para viajar o teletransportar (B-15→castillo, B-31 visión), acción de servicio de posada o
descanso (B-10), escena de texto o tarjeta (B-01, B-06, B-31), elección con consecuencia
persistente (B-26: ya cubierta con `set_flag`), encuentros scriptados por flag (B-10),
ataque nocturno ligado a descanso, y los `target` de `kill` contra ids de enemigo de
combat2 (hoy apuntan a `enemies.json`, el modelo antiguo).

Los `target` de enemigo usan los ids propuestos en CAP1-CANON (Prelude) y en el bestiario
(05-bestiario-y-jefes); se ajustan cuando se cierren allí. Las recompensas son orientativas:
el balance de economía no está diseñado.

### 9.1 Misión principal

```
ID:           HU-CAP1-001
Título:       Las Ánimas de Grisvalle
Actor:        Los Convocados (party)
Acción:       Sellar la Cripta de Santa Irsa, acudir a la llamada de Torrenegra, abrir el Bosque de Espinahonda y destruir a Vaelor en el Sepulcro de Ossaria
Beneficio:    Salvar la Marca de Grisvalle y descubrir por qué fueron convocados
Descripción:  Misión principal del capítulo, encadenada en tres etapas (HU-CAP1-002, 003 y 004). Arranca al despertar en el Círculo de las Ánimas y se cierra con la derrota de Vaelor y el epílogo en Torrenegra.
Escenario:    Recorre todo cap1_grisvalle y las cuatro dungeons de historia; la dadora inicial es la Hermana Ysolde y la final el Barón Aldric Vane.
Happy Path:   La party completa las tres etapas en orden, derrota al Párroco Hueco, a Madre Seda con Grikk y a Vaelor, y llega al epílogo con el flag cap1_completado.
Errores:      Si la party cae, aplica DEC-019 (coste económico, reaparece en el último templo) y la misión sigue activa en la etapa en curso. Una etapa no puede empezar sin el flag de cierre de la anterior.
Criterios:    - Las tres etapas se activan en orden por flags (cap1_acto1_cerrado, cap1_orlen_confeso)
              - Completable sin hacer ninguna secundaria
              - Al cerrarse pone cap1_completado y lanza el resumen del capítulo
Dependencias: Mandatory: HU-CAP1-002, HU-CAP1-003, HU-CAP1-004
```

```
ID:           HU-CAP1-002
Título:       La aldea asolada
Actor:        Los Convocados (party)
Acción:       Sellar la Cripta de Santa Irsa derrotando al Párroco Hueco
Beneficio:    Detener las noches de muertos en Vado Ceniza y lograr la primera victoria
Descripción:  Ysolde pide sellar la cripta de la capilla, de donde salen los muertos cada noche. La party baja, atraviesa la cripta y derrota al Párroco Hueco; en el altar ve la marca de Vaelor.
Escenario:    Vado Ceniza y cap1_cripta_irsa; dadora Hermana Ysolde.
Happy Path:   Habla con Ysolde, entra en la cripta, derrota al Párroco Hueco, examina el altar y vuelve a la capilla; se pone cap1_acto1_cerrado.
Errores:      Si la party huye, la cripta conserva su estado (enemigos derrotados no vuelven). Si cae, DEC-019. Si no examina el altar, el objetivo flag queda pendiente y la etapa no cierra.
Criterios:    - Objetivos: talk/ysolde/1, reach/cap1_cripta_irsa/1, kill/parroco_hueco/1, flag/cap1_marca_vaelor_vista/1
              - Al completar: pone cap1_acto1_cerrado y desencadena la llegada de Sir Cedric
              - Recompensa orientativa: 150 oro, XP de etapa, healing_potion x3 (sustituye al
                «Agua de Santa Irsa» del diseño original, sin ficha: DEC-114; R-C1F6-03, pendiente de Miki C1-1)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-010
```

```
ID:           HU-CAP1-003
Título:       La llamada de Torrenegra
Actor:        Los Convocados (party)
Acción:       Acudir al castillo, abrir el Bosque de Espinahonda derrotando a Madre Seda y Grikk, y desenmascarar a Maese Orlen en las Mazmorras de Torrenegra
Beneficio:    Ganarse la confianza del barón y descubrir quién está detrás del mal
Descripción:  Sir Cedric llama a la party al castillo. El barón encarga reabrir la ruta del bosque. Tras derrotar al jefe 1, la carta de Grikk lleva a las mazmorras, donde el Carcelero Mudo guarda a Orlen y su confesión revela el Sepulcro de Ossaria.
Escenario:    Camino Real, Torrenegra, Bosque de Espinahonda, cap1_nido_seda_n1/n2 y cap1_mazmorras_torrenegra.
Happy Path:   Audiencia, bosque, Nido, derrota de Madre Seda y Grikk, carta, mazmorras, Carcelero Mudo y confesión de Orlen; la party elige su destino.
Errores:      Si la party sale del Nido sin derrotar al jefe, la misión sigue en ese objetivo. Si la party ataca a Orlen antes de oírle, se pone cap1_orlen_ejecutado y el Sepulcro se revela igualmente por sus notas (collect).
Criterios:    - Objetivos: talk/cedric/1, talk/baron_vane/1, kill/madre_seda/1, collect/carta_grikk/1, kill/carcelero_mudo/1, flag/cap1_orlen_confeso/1
              - La derrota de Madre Seda cuenta solo cuando también cae Grikk (jefe compuesto)
              - Recompensa orientativa: 400 oro, XP de etapa, sello del barón (abre la armería del castillo)
Dependencias: Mandatory: HU-CAP1-002
              Weak: HU-CAP1-011, HU-CAP1-012
```

```
ID:           HU-CAP1-004
Título:       El mal mayor
Actor:        Los Convocados (party)
Acción:       Cruzar los Dientes de Grisvalle y destruir a Vaelor en el Sepulcro de Ossaria
Beneficio:    Acabar con la fuente de los muertos y averiguar la verdad de la convocatoria
Descripción:  Con la llave del portón, la party sube a la montaña, atraviesa las tres plantas del Sepulcro y derrota a Vaelor, que revela que también fue un Convocado.
Escenario:    Dientes de Grisvalle y cap1_sepulcro_n1..n3; cierre en Torrenegra.
Happy Path:   Recibe la llave, alcanza el Sepulcro, baja las tres plantas, derrota a Vaelor, presencia la revelación y vuelve al barón.
Errores:      Sin la llave el portón del Sepulcro no se abre (puerta cerrada con mensaje). Si la party cae ante Vaelor, DEC-019 y el combate se reinicia completo al volver.
Criterios:    - Objetivos: collect/llave_sepulcro/1, reach/cap1_sepulcro_n3/1, kill/vaelor/1, talk/baron_vane/1
              - Al completar: cap1_guardianes y cap1_completado
              - Recompensa orientativa: 600 oro, XP de etapa, título Guardianes de la Marca
Dependencias: Mandatory: HU-CAP1-003
              Weak: HU-CAP1-013, HU-CAP1-014
```

### 9.2 Misiones secundarias

```
ID:           HU-CAP1-010
Título:       El ganado del Regidor
Actor:        Regidor Tomás Brun (dador) / la party
Acción:       Cazar a la manada de lobos que diezma el ganado en el lindero del bosque
Beneficio:    Ganarse al Regidor y abrir rebajas en Vado Ceniza
Descripción:  Los lobos bajan del Bosque de Espinahonda de noche. El Regidor paga por pieles.
Escenario:    Lindero del Bosque de Espinahonda, cerca de Vado Ceniza.
Happy Path:   La party mata a la manada y entrega las pieles al Regidor desde su puerta.
Errores:      Si la party vende las pieles antes de entregarlas, el objetivo collect no se cumple hasta reunir de nuevo la cantidad.
Criterios:    - Objetivos: kill/lobo_gris/5, collect/piel_lobo/5, talk/regidor_brun/1
              - Recompensa: 80 oro, flag cap1_brun_aliado (precios del buhonero x0,9)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-002
```

```
ID:           HU-CAP1-011
Título:       Lo que Pell no debió vender
Actor:        Pell el Buhonero (dador) / la party
Acción:       Recuperar el resto del grimorio que Pell vendió a unos goblins del Camino Real
Beneficio:    Saber de dónde salió el rito y obtener una pista temprana de Vaelor
Descripción:  Pell confiesa, con mala conciencia y peor humor, que la página venía de un libro que cambió a unos goblins. La party recupera los restos en un campamento goblin.
Escenario:    Camino Real (campamento goblin) y Vado Ceniza.
Happy Path:   Mata a la partida goblin, recoge las páginas y las lleva a Pell; Ysolde (si vive) se derrumba al saberlo.
Errores:      Si se completa tras la muerte de Ysolde (B-31), cambia el texto de cierre, no la recompensa.
Criterios:    - Objetivos: kill/goblin_merodeador/3 (R-C2F6-01), collect/paginas_grimorio/1, talk/pell/1
              - Al entregar, Pell retira las páginas; tras B-31 su cierre es DLG_PELL_DEVUELTAS_YSOLDE
              - Recompensa: 60 oro, flag cap1_grimorio_conocido (línea extra con Orlen en B-26)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-002
```

```
ID:           HU-CAP1-012
Título:       Los capullos del bosque
Actor:        Sir Cedric Albor (dador) / la party
Acción:       Liberar a los soldados del barón atrapados vivos en capullos del Nido de Madre Seda
Beneficio:    Salvar vidas y ganar acceso al maestro de armas del castillo
Descripción:  Cedric perdió una patrulla en el bosque. En el Nido hay capullos interactuables: algunos guardan soldados vivos.
Escenario:    cap1_nido_seda_n1 y n2.
Happy Path:   La party abre los tres capullos con soldados vivos y vuelve a hablar con Cedric.
Errores:      Abrir un capullo con crías de araña provoca un encuentro; no falla la misión.
Criterios:    - Objetivos: flag/cap1_soldado_1_libre/1, flag/cap1_soldado_2_libre/1, flag/cap1_soldado_3_libre/1, talk/cedric/1
              - Recompensa: 120 oro, flag cap1_maestro_armas (entrenamiento en Torrenegra)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-003
```

```
ID:           HU-CAP1-013
Título:       La Mina Honda
Actor:        Capataz Hilda Grava (dadora) / la party
Acción:       Limpiar la Mina Honda de hormigas gigantes y matar a la Matriarca
Beneficio:    Reabrir la mina de Piedralba y obtener mejor equipo de Ottar
Descripción:  Las hormigas subieron por una galería nueva y la mina está cerrada. Hilda paga y Ottar forja con el mineral recuperado.
Escenario:    Piedralba y cap1_mina_honda.
Happy Path:   La party baja, mata a la Matriarca, recoge mineral y vuelve con Hilda.
Errores:      Si la party sale sin matar a la Matriarca, la mina se repuebla parcialmente (obreras) al volver.
Criterios:    - Objetivos: reach/cap1_mina_honda/1, kill/matriarca/1, collect/mineral_negro/3, talk/hilda/1
              - Recompensa: 200 oro, flag cap1_mina_abierta (stock nuevo de Ottar)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-003
```

```
ID:           HU-CAP1-014
Título:       Colmillo Roto
Actor:        Capataz Hilda Grava (dadora) / la party
Acción:       Derrotar al jefe orco Colmillo Roto en su campamento de los Dientes de Grisvalle
Beneficio:    Asegurar el paso de montaña y los caminos mineros
Descripción:  Los orcos de Colmillo Roto asaltan las recuas de Piedralba. Huyen de algo que baja del Sepulcro, lo que los hace más desesperados.
Escenario:    Campamento de Colmillo Roto (Dientes de Grisvalle).
Happy Path:   La party atraviesa el campamento y derrota a Colmillo Roto; Hilda paga.
Errores:      Si la party huye, el campamento conserva a los orcos no derrotados.
Criterios:    - Objetivos: kill/colmillo_roto/1, talk/hilda/1
              - Recompensa: 250 oro (el «Hacha de Colmillo Roto» del diseño original no tiene
                ficha: sustituida por diseño mientras el balance siga cerrado, DEC-114; R-C1F6-03,
                pendiente de Miki C1-1)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-004
```

```
ID:           HU-CAP1-015
Título:       El Alfa Ceniciento
Actor:        Hal Mediabarba (dador) / la party
Acción:       Cazar al lobo alfa de pelaje ceniza que ronda la Torre del Vigía caída
Beneficio:    Un trofeo para la posada y una historia que contar
Descripción:  Hal quiere su cabeza sobre la chimenea de El Farol Ahogado. Nadie ha vuelto de intentarlo; Hal lo cuenta como chiste.
Escenario:    Torre del Vigía caída y alrededores.
Happy Path:   La party mata al Alfa Ceniciento y entrega el trofeo; la posada cambia el modelo de la chimenea (placeholder) y Hal da comida gratis.
Errores:      Si la party cae, DEC-019; la misión sigue activa.
Criterios:    - Objetivos: kill/alfa_ceniciento/1, collect/cabeza_alfa/1, talk/hal/1
              - Recompensa: 100 oro, flag cap1_comida_gratis (descanso en la posada sin coste de comida)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-010
```

```
ID:           HU-CAP1-016
Título:       Puertas de Vado Ceniza
Actor:        Vecinos de Vado Ceniza (casas de NPC estilo Xeen) / la party
Acción:       Hablar desde la puerta con todos los vecinos y resolver tres encargos pequeños de recadero
Beneficio:    Conocer la aldea, rumores de lore y pequeñas recompensas
Descripción:  Cada casa de NPC (fachada, DEC-115) abre un diálogo al interactuar con su puerta. Tres vecinos piden algo (una medicina de Madre Ruda, una carta para Piedralba, una herramienta de Dunna).
Escenario:    Vado Ceniza y Piedralba.
Happy Path:   La party entrega los tres recados desde las puertas correspondientes.
Errores:      Un vecino que no está (de noche) responde con texto de puerta cerrada; el recado espera.
Criterios:    - Objetivos: talk/vecino_1/1, talk/vecino_2/1, talk/vecino_3/1 (ids reales en la fase de contenido)
              - Recompensa: 30 oro por recado y un rumor de lore cada uno
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-002
```

```
ID:           HU-CAP1-017
Título:       La grieta de Espinahonda
Actor:        Madre Ruda (dadora) / la party
Acción:       Cerrar el Altar de la Grieta destruyendo a los demonios menores que lo guardan y colocando la sal sagrada
Beneficio:    Dejar de encontrar demonios menores en el bosque y obtener pociones mejores
Descripción:  Madre Ruda reconoce los restos de los demonios menores: algo abrió una grieta en el bosque. Pide cerrarla con sal sagrada de Santa Irsa.
Escenario:    Bosque de Espinahonda (Altar de la Grieta) y Piedralba.
Happy Path:   La party mata a los guardianes, usa la sal en el altar y vuelve con Ruda; los encuentros de demonio del bosque desaparecen.
Errores:      Sin la sal, el altar no se cierra (mensaje). Si se cierra antes del Nido, el bosque queda más fácil, no rompe la principal.
Criterios:    - Objetivos: kill/diablillo_espina/6, flag/cap1_grieta_cerrada/1, talk/ruda/1
              - Recompensa: 150 oro, flag cap1_ruda_pociones (pociones superiores en su stock)
Dependencias: Mandatory: (ninguna)
              Weak: HU-CAP1-003
```

---

## 10. NPC del capítulo

| NPC | Lugar | Rol narrativo | Qué desbloquea |
|---|---|---|---|
| Hermana Ysolde | Capilla de Santa Irsa (Vado Ceniza) | La Convocadora; culpa y esperanza; muere en el acto III | HU-CAP1-002; templo de la aldea |
| Regidor Tomás Brun | Vado Ceniza | Autoridad escéptica; el pueblo a pie | HU-CAP1-010; rebaja del buhonero |
| Hal Mediabarba | El Farol Ahogado | Humor de taberna, rumores, descanso | Posada; HU-CAP1-015 |
| Dunna Martillo | Herrería (Vado Ceniza) | Herrera seca y práctica | Tienda de armas; recado de HU-CAP1-016 |
| Pell el Buhonero | Vado Ceniza | Vendió la página sin saberlo; comic relief culpable | Tienda de objetos; HU-CAP1-011 |
| Capataz Hilda Grava | Piedralba | Minera dura, pragmática | HU-CAP1-013, HU-CAP1-014 |
| Ottar Cotademalla | Piedralba | Armero | Tienda de armaduras (mejora tras HU-CAP1-013) |
| Madre Ruda | Piedralba | Alquimista que sabe más de lo que dice | Tienda de objetos y pociones; HU-CAP1-017 |
| Sir Cedric Albor | Itinerante → Torrenegra | Heraldo leal; trae la llamada | B-15; HU-CAP1-012 |
| Barón Aldric Vane | Torrenegra | Señor cansado de una tierra pobre | HU-CAP1-003/004; armería del castillo; llave del Sepulcro |
| Maese Orlen | Torrenegra | Sabio de la corte, informante de Vaelor | Giro del acto II; destino elegido por la party |

---

## 11. Puntos clave del mapa

| Punto | Mapa | Función narrativa |
|---|---|---|
| Círculo de las Ánimas | `cap1_grisvalle` | Inicio; lugar de la convocatoria; vuelve a brillar en el epílogo |
| Vado Ceniza | `cap1_grisvalle` | Hub del acto I; la aldea asolada |
| Capilla de Santa Irsa | Vado Ceniza | Ysolde; entrada a la cripta; templo |
| Cripta de Santa Irsa | `cap1_cripta_irsa` | Primera victoria; primera marca de Vaelor |
| Camino Real / Puente del Molinero | `cap1_grisvalle` | Emboscadas goblin; viaje al castillo |
| Castillo de Torrenegra | `cap1_torrenegra_p1/p2` | La llamada; audiencia; hub del acto II |
| Bosque de Espinahonda / Altar de la Grieta | `cap1_grisvalle` | Encargo del barón; demonios menores; secundaria de Ruda |
| El Nido de Madre Seda | `cap1_nido_seda_n1/n2` | Jefe 1; carta de Grikk |
| Mazmorras de Torrenegra | `cap1_mazmorras_torrenegra` | Traición de Orlen; revelación del Sepulcro |
| Piedralba / Mina Honda | `cap1_grisvalle`, `cap1_mina_honda` | Hub secundario; equipo; hormigas |
| Dientes de Grisvalle / Campamento de Colmillo Roto | `cap1_grisvalle` | Acceso al Sepulcro; orcos que huyen |
| Torre del Vigía caída | `cap1_grisvalle` | Lore; Alfa Ceniciento |
| Sepulcro de Ossaria | `cap1_sepulcro_n1..n3` | Jefe 2; murales; revelación |

---

## 12. Flags de historia

`cap1_party_creada`, `cap1_despertar`, `cap1_ysolde_herida`, `cap1_llegada_vado`,
`cap1_regidor_conocido`, `cap1_mision_cripta`, `cap1_noche_asedio`, `cap1_cripta_entrada`,
`cap1_parroco_derrotado`, `cap1_marca_vaelor_vista`, `cap1_acto1_cerrado`,
`cap1_llamada_castillo`, `cap1_audiencia_baron`, `cap1_mision_bosque`,
`cap1_altar_grieta_visto`, `cap1_nido_entrada`, `cap1_madre_seda_derrotada`,
`cap1_carta_grikk`, `cap1_orlen_desaparecido`, `cap1_mazmorras_entrada`,
`cap1_carcelero_derrotado`, `cap1_orlen_confeso`, `cap1_orlen_perdonado`,
`cap1_orlen_ejecutado`, `cap1_llave_sepulcro`, `cap1_sepulcro_n1`, `cap1_murales_vistos`,
`cap1_ysolde_muerta`, `cap1_santuario`, `cap1_vaelor_derrotado`, `cap1_revelacion`,
`cap1_guardianes`, `cap1_completado`.

Flags de secundarias: `cap1_brun_aliado`, `cap1_grimorio_conocido`, `cap1_soldado_1_libre`,
`cap1_soldado_2_libre`, `cap1_soldado_3_libre`, `cap1_maestro_armas`, `cap1_mina_abierta`,
`cap1_comida_gratis`, `cap1_grieta_cerrada`, `cap1_ruda_pociones`.

---

## 13. Textos que necesitan localización

Solo la intención de cada bloque; la redacción va en la fase de contenido.

| Bloque | Intención |
|---|---|
| INTRO-01..05 | El último tren: el vagón, los cinco desconocidos, el apagón, el fulgor azul, la nada |
| TARJETA-CAP1 | «Capítulo 1 — Las Ánimas de Grisvalle» |
| TARJETA-ACTO1..3 | Título de cada acto al empezarlo |
| DESPERTAR | La voz de Ysolde en la oscuridad: «Os pedí santos» |
| LLAMADA | La carta sellada del barón que lee Sir Cedric |
| CARTA-GRIKK | La carta «al amigo del castillo», con la calavera coronada |
| CONFESION-ORLEN | Lo que Orlen vendió y por qué |
| MURALES-OSSARIA | La llegada de «un hombre que cayó del cielo azul» |
| VISION-YSOLDE | La despedida del ánima de Ysolde |
| REVELACION-VAELOR | «No sois los primeros» en un idioma de la Tierra |
| EPILOGO-01..03 | Los Guardianes de la Marca; el olvido; el segundo sello |
| LORE-01..10 | Notas encontrables: diario de Ysolde, informes de Orlen, inscripciones de la cripta, cartas de soldados del Nido, placas del Sepulcro |
| VIDAS-ANTERIORES | Descripción breve de cada vida anterior para la creación de party |
| RUMORES | Una línea por casa de NPC estilo Xeen (Vado Ceniza y Piedralba) |

---

## 14. Decisiones pendientes para Miki

1. ¿La vida anterior da un rasgo mecánico de inicio o es solo narrativa? (La reco mendación es solo narrativa en el capítulo 1, para no tocar el balance cerrado de Pre-Alfa-1, DEC-114 (Prelude).) DECISION: OK
2. Destino de Maese Orlen: ¿elección de la party con flags (propuesta) o un destino fijo?  DECISION: Elección de la party
3. ¿La muerte de Ysolde en el acto III es fija o depende de lo rápido que juegue la party? DECISION: Fija
4. Título definitivo del capítulo (de trabajo: «Prelude — Las Ánimas de Grisvalle»).  DECISION: Prelude: Perfect day
5. **[CAMBIO PROPUESTO]** al canon: añadir los NPC menores `vecino_1..n` de las casas estilo Xeen, con sus ids reales en la fase de contenido.  DECISION: OK
