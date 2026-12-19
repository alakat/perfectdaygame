---
id: LORE-PRELUDE-BESTIARIO
type: doc
title: "Bestiario y jefes de Prelude (copia)"
status: vigente
tags: [lore, prelude, bestiario, copia]
relations:
  related: [LORE-001]
---

> Copia literal del 2026-12-16 de `EntornoDesarrolloVideojuegos/docs/capitulo1/05-bestiario-y-jefes.md` (proyecto Prelude). Fuente de trasfondo de PerfectDay ([[DEC-131]]); no se edita aquí: si Prelude cambia, se vuelve a copiar. Único cambio sobre el original: sus enlaces `[[ID]]` se han pasado a texto «ID (Prelude)», porque son identificadores del proyecto Prelude y aquí chocarían con los de PerfectDay. Cómo lo usa La Senda: [[LORE-001]].

# Bestiario y jefes del capítulo 1

Tareas [3], [3.1], [3.2] y [3.3] de Miki. Nombres e identificadores según CAP1-CANON (Prelude).
Ambientación: espada y brujería en clave de **isekai oscuro**. El mundo de Velmora es frío,
herrumbroso y ceniciento, y lo convocado o lo que tiene que ver con las almas lleva el
**azul ánima** (`#3FA7FF`).

**Estado:** borrador pendiente de aprobación de Miki. Todos los números de combate de este
documento son **provisionales y están por medir**. Se miden con CombatLab siguiendo
`docs/design/proceso-validacion-balanceo.md`, y los valores finales los elige Miki. Este
documento **no reabre el balance de Pre-Alfa-1** (DEC-114 (Prelude)): no toca ninguna ficha ni
ninguna terna ya calibrada, solo propone contenido nuevo dentro de la escala calibrada.

---

## 0. Reglas de partida

### 0.1 Cómo se define un enemigo (modelo combat2)

Un enemigo es una **raza** más un **tipo** (DEC-036 (Prelude)). En el motor se convierte en un
actor con Calidad (Q), HP y MP, un arma con tipo de daño y categoría, sus fichas, una familia
y un tamaño (DEC-021 (Prelude), DEC-034 (Prelude), DEC-070 (Prelude)).

- **Fichas del actor.** Son las de la raza, más las del tipo, más las fichas añadidas (si
  las hay), con los niveles `_basica`, `_avanzada` y `_maestra`.
- **Sin constructor.** Hoy no existe la tubería raza + tipo → actor: los manifests escriben
  cada enemigo a mano. Este bestiario se escribe **como si el constructor existiera**
  (MEJ-CAP1-04, sección 4).
- **Fichas negativas.** Las fichas negativas de raza (Enclenque, las Debilidades, Lento...)
  suben con el nivel igual que las demás (DEC-098 (Prelude)). Una variante de élite que suba la
  ficha de raza a `_avanzada` sube también el defecto.

### 0.2 Escala

- **Calidad (Q).** El ancla es 10, que corresponde a un humano corriente de nivel 1
  (DEC-111 (Prelude), escala corta). Un enemigo normal del capítulo va de **Q 8 a 11**, los
  minijefes de **11 a 12** y los jefes de **12 a 13**. Los rangos de Q de `razas.json`
  (goblin 8-14, orco 14-22...) son de diseño y anteriores a la escala corta, así que **no se
  usan tal cual**.
- **Vida.** Los HP de `razas.json` también son de diseño. La escala de juego es la de
  `tests/data/combatlab/balance_final.json`: goblin veterano Q8 con 66 HP, huargo Q10 con 90,
  ogro de tamaño 2 con 156, troll de tamaño 4 con 246. Ese escenario es un combate **duro**
  de 5 héroes contra 7 enemigos, con un 55,1 % de victorias. El capítulo empieza por debajo y
  termina cerca:

| Amenaza | Uso | HP orientativo (tamaño 1) | Q |
|---|---|---|---|
| I | Prólogo y acto I | 18-40 | 8-9 |
| II | Acto II | 40-70 | 9-10 |
| III | Acto III y opcionales duros | 60-95 | 10-11 |
| Minijefe | Uno por dungeon | 140-230 | 11-12 |
| Jefe | Madre Seda y Grikk, Vaelor | 260-340 (cuerpo principal) | 12-13 |

- **Party.** La party la forman 5 Convocados de la escala de los héroes de `balance_final`
  (Q 10-12, HP 24-40).
- **Por medir.** La curva de progresión de los héroes durante el capítulo está pendiente
  de diseño (no es tema de este documento). Hasta que exista, cada encuentro se mide contra
  la party del nivel esperado en esa zona.

### 0.3 Restricciones del motor que condicionan el diseño

| Restricción | Efecto en el bestiario |
|---|---|
| Sin modo combate; turnos continuos; la party ocupa una casilla; cada casilla tiene 4 espacios; los enemigos persiguen y flanquean (DEC-023 (Prelude)) | Cada criatura declara un **comportamiento en el mundo**: cómo detecta, persigue y se coloca |
| Los enemigos **no lanzan activas de apoyo** a un aliado (DEC-064 (Prelude)) | Un «clérigo» enemigo nunca cura. Los chamanes, el Párroco y Vaelor son de tipo **mago** o llevan activas ofensivas. `proteger`, `curar`, `sanar` y `bendecir` en un enemigo son decorativas |
| `destruir_no_muerto` no sirve contra los Convocados (son humanos) | Ningún enemigo la lleva |
| **No hay invocación** en combat2 (no aparece en `framework/combat2/`) | Los «esbirros» de los jefes son grupos **ya colocados** en la arena que se despiertan (sección 4, MEJ-CAP1-01 y MEJ-CAP1-02) |
| No hay cambio de fase; sí existen las condiciones `hp_pct_below` y `hp_pct_above` (`combat2_conditions.gd:190-197`) | Las fases de jefe se aproximan con fichas condicionadas y despertares por evento. Las fases reales son la MEJ-CAP1-02 |
| La familia `demonio` no tiene raza (DEC-070 (Prelude), deuda) | Se proponen **razas nuevas** (sección 1.7) |
| No hay raza `humano` de enemigo (set1 no define héroes) | Se propone la raza nueva `humano` para Vaelor y sus acólitos |

### 0.4 Razas y tipos: existentes y nuevos

| Raza | Existe en set1 | Familia | Fichas de raza |
|---|---|---|---|
| goblin | Sí | humanoide | `escurridizo`, `enclenque`, `hostigador` |
| orco | Sí | humanoide | `fuerte` |
| esqueleto | Sí | no_muerto | `resistente_oscuridad`, `placas`, `debilidad_luz`, `debilidad_fisica_aplastante` |
| fantasma | Sí | no_muerto | `etereo`, `resistente_oscuridad`, `debilidad_luz`, `debilidad_fisica_magico` |
| arana | Sí | bestia | `provoca_envenenado` |
| hormiga | Sí | bestia | `manada`, `resistente_tierra`, `debilidad_aire` |
| lobo | Sí | bestia | `manada` |
| **diablillo** | **NUEVA** | demonio | `escurridizo`, `resistente_fuego`, `debilidad_luz` |
| **zarzal** | **NUEVA** | demonio | `resistente_tierra`, `debilidad_fuego`, `lento`, `regeneracion` |
| **humano** | **NUEVA** (solo para enemigos) | humanoide | ninguna (raza neutra, como el ancla Q 10) |

Los tipos usados son **todos existentes**: guerrero, lancero, pesado, tanque, arquero,
asesino, berserker y mago. Ninguna criatura usa `clerigo` (ver DEC-064 (Prelude)). No se propone
ningún tipo nuevo.

**Decisión que necesitan las razas nuevas:** que Miki apruebe `diablillo`, `zarzal` y
`humano` (sección 6, D-BES-1). La familia `demonio` deja así de estar vacía, lo que salda la
deuda de DEC-070 (Prelude).

---

## 1. Bestiario básico (tarea [3])

**Formato de cada ficha:**
- **Tipo:** raza + tipo.
- **Familia/tamaño.**
- **Q/HP/MP:** provisionales.
- **Arma:** dados, tipo de daño, categoría y rango.
- **Fichas:** las de raza y tipo más las añadidas, en su nivel.
- **Mundo:** cómo detecta, persigue y se coloca.
- **Zona y amenaza.**
- **Lore.**
- **Visual.**

Las fichas citadas son ids reales del catálogo `game-data/rules/skills2_set1.json`
(comprobados el 2026-10-03).

### 1.1 Goblins (Tribus de la Seda Rota)

Bandas cobardes que el chamán Grikk ha unido bajo el Nido de Madre Seda. Pintan ojos de
seda blanca en los escudos.

**`goblin_merodeador` — Merodeador goblin**
- **Tipo:** goblin + guerrero.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 8 / 30 / 0.
- **Arma:** Espada corta, 1d6, corte, `espada`, rango 1.
- **Fichas:** `escurridizo_basica`, `enclenque_basica`, `hostigador_basica`,
  `escudado_basica`, `capaz_corte_basica`.
- **Mundo:** patrulla en grupos de 3 a 4; al detectar a la party rodea para atacar por los
  flancos y la espalda.
- **Zona y amenaza:** Camino Real, afueras de Vado Ceniza y lindes de Espinahonda. Amenaza I.
- **Lore:** saqueadores de caminos; huyen hacia el bosque con lo robado.
- **Visual:** pequeño (0,9 m), encorvado; escudo redondo de madera con el ojo de seda pintado.

**`goblin_hondero` — Hondero goblin**
- **Tipo:** goblin + arquero.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 8 / 26 / 0.
- **Arma:** Arco corto, 1d6, perforante, `arco`, rango 4.
- **Fichas:** las de raza más `preciso_basica`.
- **Mundo:** se queda 3 o 4 casillas atrás del grupo; si la party se le pega, retrocede.
- **Zona y amenaza:** las mismas que el merodeador. Amenaza I.
- **Lore:** los más jóvenes; disparan desde los matorrales.
- **Visual:** capucha de arpillera y arco curvo de hueso.

**`goblin_acuchillador` — Acuchillador goblin**
- **Tipo:** goblin + asesino.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 9 / 32 / 6.
- **Arma:** Dagas gemelas, 1d6, perforante, `daga`, rango 1.
- **Fichas:** las de raza, más `ataque_venenoso_basica` (el `hostigador` de raza y de tipo
  es la misma línea y no se duplica).
- **Mundo:** espera fuera de la vista y entra cuando la party ya está trabada con otro
  enemigo; busca la espalda.
- **Zona y amenaza:** Espinahonda y Nido de Madre Seda. Amenaza II.
- **Lore:** untan las dagas con veneno ordeñado de las arañas del Nido.
- **Visual:** cuerpo pintado de blanco con hilos de seda; dagas verdosas.

**`goblin_chaman` — Chamán de la Seda**
- **Tipo:** goblin + mago.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 9 / 28 / 12.
- **Arma:** Bastón de tótem, 1d4, aplastante, `baston`, rango 1.
- **Fichas:** las de raza, más `misil_magico_basica`, `calor_en_cono_basica` y
  `provoca_maldito_basica` (añadida).
- **Mundo:** se coloca detrás de la línea; lanza el cono si hay 2 o más objetivos. Sin
  arma a distancia, para que la política automática le proponga la activa (ver la nota de
  la maga en `balance_final`).
- **Zona y amenaza:** Nido de Madre Seda. Amenaza II.
- **Lore:** aprendices de Grikk; no curan, maldicen.
- **Visual:** máscara de seda con un único ojo pintado y bastón con una cría de araña
  disecada.

### 1.2 Orcos (Clan de Colmillo Roto)

Bajan de los Dientes de Grisvalle porque algo los empuja desde el Sepulcro de Ossaria.

**`orco_guerrero` — Guerrero orco**
- **Tipo:** orco + guerrero.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 10 / 60 / 0.
- **Arma:** Hacha de guerra, 1d8, corte, `hacha`, rango 1.
- **Fichas:** `fuerte_basica`, `escudado_basica`, `capaz_corte_basica`.
- **Mundo:** avanza de frente y aguanta la línea.
- **Zona y amenaza:** Dientes de Grisvalle y Campamento de Colmillo Roto. Amenaza III.
- **Lore:** disciplina brutal; cada cicatriz es un rango.
- **Visual:** 1,9 m; piel gris verdosa y hombreras de hueso.

**`orco_berserker` — Rabiador orco**
- **Tipo:** orco + berserker.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 10 / 65 / 0.
- **Arma:** Gran hacha, 1d12, corte, `hacha`, rango 1.
- **Fichas:** `fuerte_basica`, `rabioso_basica`.
- **Mundo:** carga al más cercano y no se retira nunca.
- **Zona y amenaza:** Dientes de Grisvalle. Amenaza III.
- **Lore:** mascan raíz de ceniza antes de la batalla.
- **Visual:** sin armadura, pintura de ceniza y ojos en brasa.

**`orco_lancero` — Lancero orco**
- **Tipo:** orco + lancero.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 10 / 58 / 0.
- **Arma:** Lanza larga, 1d8, perforante, `lanza`, rango 1.
- **Fichas:** `fuerte_basica`, `escudado_basica`, `capaz_perforante_basica`.
- **Mundo:** guarda los pasos estrechos; aguanta la posición y castiga al que entra.
- **Zona y amenaza:** paso de montaña. Amenaza III.
- **Lore:** guardianes del paso del clan.
- **Visual:** lanza con banderín de piel.

**`orco_bruto` — Bruto orco**
- **Tipo:** orco + pesado.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 11 / 90 / 12.
- **Arma:** Maza pesada, 2d6, aplastante, `mazo`, rango 1.
- **Fichas:** `fuerte_basica`, `capaz_aplastante_basica`, `provocar_basica`.
- **Mundo:** provoca y aplasta al más blando.
- **Zona y amenaza:** Campamento de Colmillo Roto. Amenaza III (élite).
- **Lore:** rompepuertas del clan.
- **Visual:** 2,1 m, hombros enormes y maza de piedra atada con cuero.

### 1.3 Esqueletos (los Desenterrados)

Muertos levantados por la voluntad de Vaelor. Las cuencas brillan en azul ánima.

**`esqueleto_soldado` — Soldado desenterrado**
- **Tipo:** esqueleto + guerrero.
- **Familia/tamaño:** no_muerto, 1.
- **Q/HP/MP:** 9 / 36 / 0.
- **Arma:** Espada oxidada, 1d6, corte, `espada`, rango 1.
- **Fichas:** `resistente_oscuridad_basica`, `placas_basica`, `debilidad_luz_basica`,
  `debilidad_fisica_aplastante_basica`, `escudado_basica`, `capaz_corte_basica`.
- **Mundo:** se levanta al paso de la party (grupo dormido) y persigue sin descanso.
- **Zona y amenaza:** Círculo de las Ánimas (primer combate), Cripta de Santa Irsa y Sepulcro
  de Ossaria. Amenaza I y II.
- **Lore:** aldeanos de Vado Ceniza enterrados en la capilla.
- **Visual:** huesos amarillentos, jirones de mortaja y escudo podrido.

**`esqueleto_arquero` — Arquero desenterrado**
- **Tipo:** esqueleto + arquero.
- **Familia/tamaño:** no_muerto, 1.
- **Q/HP/MP:** 9 / 32 / 0.
- **Arma:** Arco viejo, 1d8, perforante, `arco`, rango 4.
- **Fichas:** las de raza más `preciso_basica`.
- **Mundo:** se queda en el fondo de las salas y dispara aunque la party esté trabada (la
  adyacencia no da cobertura, DEC-023 (Prelude)).
- **Zona y amenaza:** Cripta y Sepulcro. Amenaza I y II.
- **Lore:** cazadores muertos de la Marca.
- **Visual:** carcaj vacío del que salen flechas de luz azul.

**`esqueleto_lancero` — Lancero desenterrado**
- **Tipo:** esqueleto + lancero.
- **Familia/tamaño:** no_muerto, 1.
- **Q/HP/MP:** 10 / 40 / 0.
- **Arma:** Lanza, 1d8, perforante, `lanza`, rango 1.
- **Fichas:** las de raza, más `escudado_basica` y `capaz_perforante_basica`.
- **Mundo:** guarda puertas y pasillos.
- **Zona y amenaza:** Mazmorras de Torrenegra y Sepulcro. Amenaza II.
- **Lore:** la antigua guardia de Torrenegra.
- **Visual:** yelmo abollado con el emblema de la torre negra.

**`esqueleto_guardian` — Guardián osario**
- **Tipo:** esqueleto + tanque.
- **Familia/tamaño:** no_muerto, 1.
- **Q/HP/MP:** 10 / 70 / 4.
- **Arma:** Mangual, 1d6, aplastante, `maza`, rango 1.
- **Fichas:** las de raza, más `acorazado_basica` y `proteger_basica` (la de proteger es
  decorativa, DEC-064 (Prelude)).
- **Mundo:** se interpone en el hueco más cercano a la party.
- **Zona y amenaza:** Sepulcro de Ossaria. Amenaza III.
- **Lore:** huesos de guerreros fundidos con placas de osario.
- **Visual:** 1,9 m, escudo torre hecho de costillas.

### 1.4 Fantasmas (las Ánimas)

Almas de convocatorias fallidas que Vaelor no pudo atar a ningún cuerpo. Son el gancho
isekai del bestiario: hubo otros antes que los Convocados.

**`anima_errante` — Ánima errante**
- **Tipo:** fantasma + mago.
- **Familia/tamaño:** no_muerto, 1.
- **Q/HP/MP:** 11 / 32 / 12.
- **Arma:** Toque helado, 1d6, oscuridad, `natural`, rango 1.
- **Fichas:** `etereo_basica`, `resistente_oscuridad_basica`, `debilidad_luz_basica`,
  `debilidad_fisica_magico_basica`, `misil_magico_basica`, `calor_en_cono_basica`.
- **Mundo:** atraviesa la oscuridad flotando y se mantiene a media distancia.
- **Zona y amenaza:** Sepulcro de Ossaria. Amenaza III.
- **Lore:** murmuran en idiomas de la Tierra; un Convocado puede reconocer palabras.
- **Visual:** silueta humana translúcida de azul ánima, con ropa moderna desdibujada.

**`espectro_lamento` — Espectro del lamento**
- **Tipo:** fantasma + asesino.
- **Familia/tamaño:** no_muerto, 1.
- **Q/HP/MP:** 11 / 36 / 6.
- **Arma:** Garra de escarcha, 1d6, oscuridad, `natural`, rango 1.
- **Fichas:** las de raza, más `hostigador_basica` y `provoca_debil_basica` (añadida; sustituye
  a `ataque_venenoso` del tipo asesino porque el veneno no encaja en un fantasma).
- **Mundo:** aparece por la espalda.
- **Zona y amenaza:** Mazmorras de Torrenegra (celdas) y Sepulcro. Amenaza II y III.
- **Lore:** presos muertos en las celdas del barón.
- **Visual:** jirones azules con grilletes fantasmales.

### 1.5 Arañas (prole de Madre Seda)

**`arana_tejedora` — Tejedora**
- **Tipo:** arana, sin tipo; es la arana base.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 9 / 40 / 0.
- **Arma:** Colmillos, 1d6, perforante, `natural`, rango 1.
- **Fichas:** `provoca_envenenado_basica`.
- **Mundo:** espera inmóvil en el techo o en la red y se activa al entrar la party en su
  radio.
- **Zona y amenaza:** Espinahonda y Nido de Madre Seda. Amenaza II.
- **Lore:** tejen el bosque entero para su madre.
- **Visual:** 1,2 m de envergadura, gris violeta y pelo áspero.

**`arana_saltadora` — Saltadora**
- **Tipo:** arana + asesino.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 10 / 38 / 6.
- **Arma:** Colmillos, 1d6, perforante, `natural`, rango 1.
- **Fichas:** `provoca_envenenado_basica`, `hostigador_basica`, `ataque_venenoso_basica`.
- **Mundo:** flanquea siempre.
- **Zona y amenaza:** Nido. Amenaza II.
- **Lore:** las cazadoras de la camada.
- **Visual:** más estilizada, con patas largas y bandas rojizas.

**`arana_escupidora` — Escupidora**
- **Tipo:** arana + arquero.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 9 / 34 / 0.
- **Arma:** Escupitajo, 1d6, agua, `natural`, rango 3.
- **Fichas:** `provoca_envenenado_basica`, `preciso_basica`.
- **Mundo:** se queda tras las redes y dispara.
- **Zona y amenaza:** Nido, nivel 2. Amenaza II.
- **Lore:** el veneno líquido corroe el cuero.
- **Visual:** abdomen hinchado y translúcido.

**`cria_de_seda` — Cría de seda**
- **Tipo:** arana, sin tipo.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 8 / 18 / 0.
- **Arma:** Mordisco, 1d4, perforante, `natural`, rango 1.
- **Fichas:** `provoca_envenenado_basica` y `enclenque_basica` (añadida).
- **Mundo:** grupos de 4 a 6 que se despiertan en la arena de Madre Seda.
- **Zona y amenaza:** Nido. Amenaza I (en masa, II).
- **Lore:** la camada.
- **Visual:** del tamaño de un perro y casi blanca.

### 1.6 Hormigas gigantes (Mina Honda)

**`hormiga_obrera` — Obrera**
- **Tipo:** hormiga + guerrero.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 8 / 34 / 0.
- **Arma:** Mandíbulas, 1d6, aplastante, `natural`, rango 1.
- **Fichas:** `manada_basica`, `resistente_tierra_basica`, `debilidad_aire_basica`,
  `escudado_basica`.
- **Mundo:** grupos de 3 que bloquean galerías.
- **Zona y amenaza:** Mina Honda de Piedralba. Amenaza II.
- **Lore:** cavaron hasta la veta de plata y se comieron a los mineros.
- **Visual:** 1,4 m de largo y coraza parda.

**`hormiga_soldado` — Soldado**
- **Tipo:** hormiga + tanque.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 10 / 65 / 4.
- **Arma:** Tenazas, 1d8, corte, `natural`, rango 1.
- **Fichas:** las de raza, más `acorazado_basica` y `proteger_basica` (decorativa).
- **Mundo:** primera línea.
- **Zona y amenaza:** Mina Honda. Amenaza II y III.
- **Lore:** la guardia de la Matriarca.
- **Visual:** cabeza enorme con tenazas serradas.

**`hormiga_escupidora` — Escupeácido**
- **Tipo:** hormiga + arquero.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 9 / 30 / 0.
- **Arma:** Ácido, 1d6, tierra, `natural`, rango 3.
- **Fichas:** las de raza más `preciso_basica`.
- **Mundo:** detrás de las soldado.
- **Zona y amenaza:** Mina Honda. Amenaza II.
- **Lore:** el ácido funde la roca.
- **Visual:** abdomen amarillo que gotea.

### 1.7 Lobos

**`lobo_gris` — Lobo gris**
- **Tipo:** lobo, sin tipo.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 9 / 34 / 0.
- **Arma:** Fauces, 1d6, perforante, `natural`, rango 1.
- **Fichas:** `manada_basica`.
- **Mundo:** manadas de 3 a 4 que rodean; detección amplia.
- **Zona y amenaza:** praderas de la Marca y el Camino Real. Amenaza I.
- **Lore:** matan el ganado de Vado Ceniza.
- **Visual:** pelaje gris y flaco.

**`lobo_ceniciento` — Lobo ceniciento**
- **Tipo:** lobo + berserker.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 10 / 48 / 0.
- **Arma:** Fauces, 1d6+1, corte, `natural`, rango 1.
- **Fichas:** `manada_basica`, `rabioso_basica`.
- **Mundo:** carga sin retirarse.
- **Zona y amenaza:** Espinahonda y Dientes de Grisvalle. Amenaza II.
- **Lore:** lobos que bebieron en el Altar de la Grieta.
- **Visual:** pelaje de ceniza y brasas en los ojos.

**`huargo` — Huargo**
- **Tipo:** lobo, sin tipo, con fichas añadidas.
- **Familia/tamaño:** bestia, 1.
- **Q/HP/MP:** 10 / 90 / 0 (el valor calibrado de `balance_final`).
- **Arma:** Fauces, 1d6+1, corte, `natural`, rango 1.
- **Fichas:** `manada_basica` y `fuerte_basica` (añadida).
- **Mundo:** acompaña a los orcos.
- **Zona y amenaza:** Dientes de Grisvalle. Amenaza III.
- **Lore:** montura de guerra del clan.
- **Visual:** 1,3 veces un lobo, con collar de pinchos.

### 1.8 Demonios menores del bosque (razas NUEVAS)

Brotan del **Altar de la Grieta**, una herida del mundo en el corazón de Espinahonda abierta
por la misma magia que convocó a los héroes. Es la deuda isekai: cada convocatoria rasga
algo.

**Raza nueva `diablillo` — Diablillo de Espinahonda**
- **Familia/tamaño:** demonio, 1.
- **Fichas:** `escurridizo_basica`, `resistente_fuego_basica`, `debilidad_luz_basica`.
- **Arma natural:** Garras, 1d6, corte, `natural`, rango 1.
- **Rangos de diseño:** Q 9-15, HP 12-20, MP 6.
- **Lore:** pequeños, crueles y risueños; huelen a azufre y savia.

**Raza nueva `zarzal` — Engendro de zarza**
- **Familia/tamaño:** demonio, **2**.
- **Fichas:** `resistente_tierra_basica`, `debilidad_fuego_basica`, `lento_basica`,
  `regeneracion_basica`.
- **Arma natural:** Látigos de espina, 1d8, perforante, `natural`, rango 1.
- **Rangos de diseño:** Q 10-16, HP 40-60.
- **Lore:** maleza poseída que se rehace si no se quema.

**`diablillo_espina` — Diablillo de espina**
- **Tipo:** diablillo + asesino.
- **Familia/tamaño:** demonio, 1.
- **Q/HP/MP:** 9 / 30 / 6.
- **Arma:** Garras, 1d6, corte, `natural`, rango 1.
- **Fichas:** las de raza, más `hostigador_basica` y `ataque_venenoso_basica`.
- **Mundo:** grupos de 3 que aparecen entre los árboles a la espalda de la party.
- **Zona y amenaza:** Espinahonda. Amenaza II.
- **Lore:** espían a los viajeros para el Altar.
- **Visual:** 0,8 m; piel de corteza rojiza y cuernos de espino.

**`fuego_fatuo` — Fuego fatuo**
- **Tipo:** diablillo + mago.
- **Familia/tamaño:** demonio, 1.
- **Q/HP/MP:** 10 / 26 / 12.
- **Arma:** Chispa, 1d4, fuego, `natural`, rango 1.
- **Fichas:** las de raza, más `misil_magico_basica` y `calor_en_cono_basica`.
- **Mundo:** flota a distancia y engaña: de lejos parece una antorcha amiga.
- **Zona y amenaza:** Espinahonda, de noche. Amenaza II.
- **Lore:** atrae a los extraviados.
- **Visual:** núcleo de brasa con cara diminuta y halo naranja.

**`cornudo_espinahonda` — Cornudo del bosque**
- **Tipo:** diablillo + berserker.
- **Familia/tamaño:** demonio, 1.
- **Q/HP/MP:** 10 / 60 / 6.
- **Arma:** Cuernos y garras, 1d10, corte, `natural`, rango 1.
- **Fichas:** las de raza más `rabioso_basica`.
- **Mundo:** carga en línea recta.
- **Zona y amenaza:** alrededores del Altar de la Grieta. Amenaza II y III.
- **Lore:** el diablillo que sobrevive a cien lunas crece.
- **Visual:** 1,7 m, astas ramificadas y pezuñas.

**`zarzal_engendro` — Engendro de zarza**
- **Tipo:** zarzal + tanque.
- **Familia/tamaño:** demonio, 2.
- **Q/HP/MP:** 10 / 120 / 4.
- **Arma:** Látigos de espina, 1d8, perforante, `natural`, rango 1.
- **Fichas:** las de raza, más `acorazado_basica` y `proteger_basica` (decorativa).
- **Mundo:** bloquea senderos y no persigue lejos (lento).
- **Zona y amenaza:** Espinahonda y Altar de la Grieta. Amenaza III.
- **Lore:** «quémalo o vuelve».
- **Visual:** masa de zarzas de 1,8 m con un corazón rojo palpitante.

### 1.9 Humanos de Ossaria (raza NUEVA `humano`, enemigos)

**`acolito_ossaria` — Acólito de Ossaria**
- **Tipo:** humano + mago.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 10 / 40 / 12.
- **Arma:** Daga ritual, 1d4, perforante, `daga`, rango 1.
- **Fichas:** `misil_magico_basica`, `provoca_maldito_basica`, `resistente_oscuridad_basica`.
- **Mundo:** se queda en la retaguardia.
- **Zona y amenaza:** Sepulcro de Ossaria y, uno, el informante en las Mazmorras de
  Torrenegra. Amenaza III.
- **Lore:** buscadores de la inmortalidad que sirven a Vaelor a cambio de una «segunda
  convocatoria».
- **Visual:** hábito gris, máscara de hueso y un candil azul ánima.

**`humano_bandido` — Saqueador** (opcional, relleno del Camino Real)
- **Tipo:** humano + guerrero.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 9 / 40 / 0.
- **Arma:** Espada, 1d8, corte, `espada`, rango 1.
- **Fichas:** `escudado_basica`, `capaz_corte_basica`.
- **Zona y amenaza:** Camino Real. Amenaza I y II.
- **Visual:** capa embarrada.

### 1.10 Tabla resumen por zona y nivel de amenaza

| Zona (canon) | Acto | Amenaza | Criaturas |
|---|---|---|---|
| Círculo de las Ánimas | Prólogo | I | `esqueleto_soldado` ×2 (primer combate, tutorial) |
| Camino Real y praderas de la Marca | I | I | `goblin_merodeador`, `goblin_hondero`, `lobo_gris`, `humano_bandido` |
| Cripta de Santa Irsa | I | I-II | `esqueleto_soldado`, `esqueleto_arquero`; minijefe **Párroco Hueco** |
| Bosque de Espinahonda | II | II | `diablillo_espina`, `fuego_fatuo`, `lobo_ceniciento`, `arana_tejedora`, `goblin_acuchillador`; cerca del Altar: `cornudo_espinahonda`, `zarzal_engendro` |
| El Nido de Madre Seda (n1, n2) | II | II-III | `arana_tejedora`, `arana_saltadora`, `arana_escupidora`, `goblin_chaman`, `goblin_acuchillador`, `cria_de_seda`; **jefe Madre Seda y Grikk** |
| Mazmorras de Torrenegra | II | II-III | `esqueleto_lancero`, `espectro_lamento`, `acolito_ossaria` (×1); minijefe **Carcelero Mudo** |
| Mina Honda de Piedralba (opcional) | II-III | II-III | `hormiga_obrera`, `hormiga_soldado`, `hormiga_escupidora`; minijefe **Matriarca** |
| Dientes de Grisvalle | III | III | `orco_guerrero`, `orco_berserker`, `orco_lancero`, `huargo`, `lobo_ceniciento`; opcionales: **Colmillo Roto** (Campamento) y **Alfa Ceniciento** |
| Sepulcro de Ossaria (n1-n3) | III | III-IV | `esqueleto_*`, `esqueleto_guardian`, `anima_errante`, `espectro_lamento`, `acolito_ossaria`; **jefe Vaelor** |

**Recuento:** 30 criaturas de bestiario (sin contar `humano_bandido`, que es opcional), 5
minijefes y 2 jefes de zona (el de Madre Seda son dos actores).

---

## 2. Jefes de zona y minijefes (tarea [3.1])

### 2.1 Madre Seda y Grikk Ojoseda — jefe del Nido de Madre Seda

**Lore.** Madre Seda es una araña de la época anterior a la Marca, dormida bajo
Espinahonda. Despertó cuando se abrió la Grieta. Grikk Ojoseda, un chamán goblin al que
expulsaron de su tribu, la «domó» o eso cree: en realidad Madre Seda lo lleva encima porque
le da de comer. Grikk lleva una carta con el **sello de Vaelor**, que le pagó por cortar el
bosque y aislar Torrenegra. Esa carta es la pista que abre el acto III.

**¿Uno o dos actores? Propuesta: dos actores en la misma casilla, sin tocar el motor.**

| Opción | Cómo | Ventaja | Coste |
|---|---|---|---|
| A. Un solo actor «Madre Seda y Grikk» | Un actor de tamaño 4 con el arma de la araña y las activas del chamán | Trivial | Se pierde el momento «matas al jinete o a la montura»; un actor solo tiene un arma |
| **B. Dos actores en la misma casilla (recomendada)** | Madre Seda de **tamaño 2** (2 espacios) y Grikk de **tamaño 1** (1 espacio) en la **misma casilla**, que tiene 4 espacios (DEC-023 (Prelude)). El renderizado pone a Grikk encima de la araña | **Cero cambios de motor.** Dos objetivos con decisiones reales: matar primero a Grikk corta la magia, matar a la araña quita el daño grande | Grikk es alcanzable cuerpo a cuerpo como cualquier ocupante de la casilla. Se acepta: «le tiras del lomo» |
| C. Montura de verdad | Grikk ocupa 0 espacios sobre la montura, no se puede tocar cuerpo a cuerpo mientras la montura viva y desmonta al morir ella | La más fiel | Necesita la **MEJ-CAP1-03 (jinete)** del motor |

Se recomienda la **B** para el capítulo 1 y dejar la **C** como mejora futura. La «gigante»
es visual: el modelo es enorme aunque el actor ocupe 2 espacios.

**Madre Seda**
- **Tipo:** arana, sin tipo, con fichas añadidas.
- **Familia/tamaño:** bestia, 2.
- **Q/HP/MP:** 12 / 300 / 0.
- **Arma:** Colmillos de la Madre, 2d6, perforante, `natural`, rango 1.
- **Fichas:** `provoca_envenenado_avanzada`, `terrible_basica`, `acorazado_basica` y
  `regeneracion_basica`. La regeneración se pierde en la fase 2 si existe la MEJ-CAP1-02.

**Grikk Ojoseda**
- **Tipo:** goblin + mago.
- **Familia/tamaño:** humanoide, 1.
- **Q/HP/MP:** 11 / 90 / 12.
- **Arma:** Bastón de seda, 1d4, aplastante, `baston`, rango 1.
- **Fichas:** `escurridizo_basica`, `enclenque_basica`, `hostigador_basica`,
  `misil_magico_avanzada`, `calor_en_cono_basica`, `provoca_maldito_basica`,
  `silenciar_basica`.

**Fases.** Con la MEJ-CAP1-02 son fases reales. Sin ella, la fase 2 se aproxima con
despertares por distancia.

1. **«La reina en su trono»** (100-50 % de vida de Madre Seda). Grikk lanza el misil al
   héroe más expuesto y silencia al lanzador de la party. Madre Seda muerde y envenena.
2. **«La camada»** (por debajo del 50 %). Despiertan 2 grupos de 3 `cria_de_seda` en los
   nichos laterales de la arena. Sin la MEJ-CAP1-02, se colocan **ya en la arena**, dormidos y
   a 4 casillas, y por persecución (DEC-023 (Prelude)) llegan escalonados hacia la ronda 3 o 4.
3. **«Desmonte»** (si muere Grikk). Madre Seda sigue sola; los demás enemigos, si los hay,
   huyen (decorativo, por diálogo o texto). Si muere antes Madre Seda, Grikk cae a la
   casilla (cambio solo visual) y lucha a pie.

**Esbirros.** Crías de seda (2×3) y, a la entrada de la arena, 2 `goblin_chaman`.

**Arena.** Sala circular de 7×7 en el nivel 2 del Nido. Red en el suelo (decorativa), 4
nichos con capullos y un pilar central de seda que bloquea la línea de cuerpo a cuerpo
diagonal y obliga a girar. Se entra por un único pasillo.

**Recompensas.**
- La **Carta sellada de Vaelor** (objeto de misión: dispara el acto II.b).
- La **Glándula de Madre Seda**, ingrediente para que Madre Ruda fabrique antídotos mejores.
- El arma única **«Aguijón de la Madre»** (daga, perforante).
- Oro.

**Capacidades de motor que faltan.**
- Fases reales: MEJ-CAP1-02.
- Jinete: MEJ-CAP1-03, opcional.
- Ninguna es imprescindible con la opción B.

### 2.2 Vaelor el Desenterrado — jefe del Sepulcro de Ossaria (mal mayor del capítulo)

**Lore.** Hace trescientos años, los sacerdotes de Ossaria convocaron a un hombre de la
Tierra para que fuera su campeón. Funcionó: el Convocado venció la guerra que le encargaron.
Después lo traicionaron y lo enterraron vivo para que nadie más tuviera su poder. Bajo la
piedra, aquel hombre aprendió a no morir. Hoy, Vaelor reúne las almas de las convocatorias
para abrir una puerta de vuelta a casa, aunque cueste la Marca entera. La Hermana Ysolde
convocó a los héroes con **una página robada de su grimorio**, y él lo sabe.

**Revelación final:** «No sois los primeros. Yo también desperté en un círculo de piedras».

**Ficha**
- **Tipo:** humano + mago, con fichas añadidas.
- **Familia/tamaño:** humanoide, 1. Visualmente es un no-muerto, pero se mantiene en la
  familia humanoide para no dar ventaja de familia a las fichas de cazador sin decidirlo;
  queda como decisión D-BES-4.
- **Q/HP/MP:** 13 / 280 / 12.
- **Arma:** Báculo de Ossaria, 1d6, oscuridad, `baston`, rango 1.
- **Fichas:** `misil_magico_avanzada`, `calor_en_cono_avanzada`, `imbuido_oscuridad_basica`,
  `robar_vida_basica`, `provoca_maldito_avanzada`, `silenciar_basica`,
  `resistente_oscuridad_avanzada` y `debilidad_luz_basica`. La debilidad es el punto flaco
  que se puede descubrir en la historia: la luz de Santa Irsa.

**Fases.**

1. **«El anfitrión»** (100-60 %). Vaelor se queda tras 2 `esqueleto_guardian` y lanza el
   cono si hay 2 o más objetivos. 2 `anima_errante` flotan en los flancos.
2. **«Las campanas del osario»** (60-30 %). Despiertan los 4 nichos de la cripta: 2
   `esqueleto_soldado` y 2 `espectro_lamento`. Sin la MEJ-CAP1-02, los nichos son grupos
   dormidos que se activan cuando la party pisa el anillo interior de la sala (un
   disparador de mapa existente: entidad `trap` o `switch` con efectos; hay que confirmar
   que un efecto puede despertar un grupo, MEJ-CAP1-08).
3. **«Desenterrado»** (por debajo del 30 %). Vaelor sale del círculo y pelea cuerpo a cuerpo
   con `robar_vida`. Con la MEJ-CAP1-02 cambia su conjunto de fichas a un perfil berserker,
   con `rabioso_basica`. Sin ella, la fase no existe mecánicamente y es solo texto.

**Esbirros.** No hay invocación en el motor. Todos los esbirros están **colocados de
antemano** y se despiertan por distancia o por disparador. La invocación real es la
MEJ-CAP1-01 (la activa «Invocar»: crea un actor de un tipo dado en un espacio libre
adyacente, con su coste en MP), deseable para el capítulo 2.

**Arena.** Rotonda de 9×9 en el nivel 3 del Sepulcro. El Círculo de Ossaria (igual que el
de las Ánimas) está en el centro, con 4 nichos de osario en las diagonales. Hay 4 braseros
apagados: encenderlos con la luz de Santa Irsa (objeto de historia) aplica la debilidad a
la luz. Es una entidad `switch` con efectos; hay que confirmar que un efecto puede aplicar
un estado o una ficha a un actor (MEJ-CAP1-08).

**Recompensas.**
- El **Grimorio de Ossaria**, que es el gancho del capítulo 2.
- El **Anillo del Primer Convocado** (equipo único).
- Mucho oro y experiencia.
- El fin del capítulo.

### 2.3 Minijefes (formato breve)

| Minijefe | Raza + tipo | Tam. | Q / HP / MP | Arma | Fichas clave | Escolta | Arena y papel |
|---|---|---|---|---|---|---|---|
| **El Párroco Hueco** (`parroco_hueco`) | esqueleto + mago | 1 | 11 / 140 / 12 | Incensario, 1d6, aplastante, `maza` | de raza, más `misil_magico_basica`, `calor_en_cono_basica` («llama sacrílega») y `provoca_maldito_basica` | 2 `esqueleto_soldado` y 1 `esqueleto_arquero` | Altar de la Cripta de Santa Irsa. **Primera victoria** del capítulo: tiene que ganarse con la party recién formada (amenaza II baja) |
| **El Carcelero Mudo** (`carcelero_mudo`) | esqueleto + pesado | **2** (variante) | 11 / 170 / 12 | Llavero y grillete, 2d6, aplastante, `mazo` | de raza, más `fuerte_basica`, `capaz_aplastante_basica`, `provocar_basica` y `provoca_paralizado_basica` (los grilletes) | 2 `esqueleto_lancero` | Patio de celdas de las Mazmorras de Torrenegra. Suelta la llave de la celda de Orlen |
| **Colmillo Roto** (`colmillo_roto`) | orco + berserker | 1 | 12 / 180 / 0 | Gran hacha partida, 1d12, corte, `hacha` | `fuerte_avanzada`, `rabioso_avanzada` y `ataque_extra_basica` | 2 `orco_guerrero` y 1 `huargo` | Campamento de Colmillo Roto (opcional). Suelta el estandarte del clan, que da paso franco por el paso |
| **El Alfa Ceniciento** (`alfa_ceniciento`) | lobo + berserker | **2** (variante) | 11 / 150 / 0 | Fauces, 2d6, corte, `natural` | `manada_avanzada`, `manada_dano_basica`, `rabioso_basica` y `terrible_basica` | 3 `lobo_ceniciento` | Claro de los Dientes de Grisvalle (opcional, encargo de Vado Ceniza por el ganado) |
| **La Matriarca** (`matriarca`) | hormiga + tanque | **4** (variante) | 11 / 230 / 4 | Mandíbulas de la reina, 2d6, aplastante, `natural` | de raza, más `acorazado_avanzada` y `regeneracion_basica` | 2 `hormiga_soldado` y 2 `hormiga_escupidora` | Cámara de la reina en la Mina Honda (opcional) |

Tres minijefes necesitan un **tamaño de variante distinto del de su raza**: el Carcelero (2),
el Alfa (2) y la Matriarca (4). El actor ya admite el `size` que quiera; lo que falta es que
el constructor de raza + tipo acepte esa sobrescritura (MEJ-CAP1-06).

---

## 3. Sustitutos temporales de enemigos (placeholders)

Todo el arte se genera después. Hasta entonces, **cada criatura se ve como una composición de
primitivas de Godot** (BoxMesh, PrismMesh, SphereMesh, CylinderMesh, TorusMesh, CapsuleMesh).
Las genera la fábrica de visuales de enemigo (`framework/render/enemy_visual_factory.gd`),
que hoy pone una cápsula de color si falta el modelo, a partir de los datos del bestiario.
Ningún sustituto es un fichero de arte: todos son datos. Esto es la MEJ-CAP1-07.

### 3.1 Cuerpo: cubo por raza (color) y por tamaño

| Raza | Familia | Color del cubo | Notas |
|---|---|---|---|
| goblin | humanoide | `#5E7F3A` verde musgo | |
| orco | humanoide | `#3F5A2E` verde oscuro | |
| humano | humanoide | `#8C6A4F` cuero | |
| lobo | bestia | `#6B6B6B` gris | Cubo alargado (más largo que alto) |
| arana | bestia | `#4B2E5C` violeta | Caja achatada y ancha |
| hormiga | bestia | `#7A2E1F` rojo óxido | Caja alargada |
| esqueleto | no_muerto | `#D8D0B8` hueso | Cuencas: 2 esferas emisivas `#3FA7FF` |
| fantasma | no_muerto | `#6FA8DC` con alfa 0,5 | Emisivo `#3FA7FF`; flota 0,3 m |
| diablillo | demonio | `#8B1A1A` carmesí | |
| zarzal | demonio | `#3B2A1A` pardo oscuro | Esfera emisiva roja (corazón) |

| Tamaño (`size`) | Caja (ancho × alto × fondo, m) | Huella |
|---|---|---|
| 1 | 0,7 × 0,9 × 0,7 (bestias: 0,6 × 0,6 × 1,0) | 1 espacio |
| 2 | 1,2 × 1,3 × 1,0 | 2 espacios |
| 4 | 1,9 × 1,6 × 1,9 | La casilla entera |

### 3.2 Marca de tipo (una primitiva encima del cubo)

| Tipo | Marca | Color |
|---|---|---|
| guerrero | Placa vertical delante (escudo) | `#A0A0A0` |
| lancero | Cilindro fino de 1,2 m inclinado hacia delante (asta) | `#C8B07A` |
| pesado | Cubo achatado grande sobre los hombros | `#5A4A3A` |
| tanque | Placa frontal ancha que cubre todo el frente | `#7A8A9A` |
| arquero | Cono apuntando hacia delante | `#C8B07A` |
| asesino | Dos prismas finos cruzados (dagas) | `#9AD0A0` |
| berserker | Prisma rojo en cuña sobre la cabeza | `#C0392B` |
| mago | Esfera emisiva flotando 0,2 m sobre el cubo | `#3FA7FF` (no-muertos y Ossaria) o `fuego_brujo` (`#FF9933`) (demonios y goblins) |
| sin tipo | Ninguna | — |

### 3.3 Indicadores comunes

- **Encaramiento:** una cuña blanca pequeña en la cara frontal. Es obligatoria, porque en
  DEC-023 (Prelude) el encaramiento importa.
- **Etiqueta flotante (Label3D en modo billboard):** nombre más tier, por ejemplo «Merodeador
  goblin» o «Párroco Hueco [minijefe]». Se ve con la tecla de inspección y siempre durante el
  combate.
- **Barra de vida:** billboard sobre la etiqueta; solo con combate activo.
- **Tinte por tier:**
  - normal: sin aro;
  - élite: aro plateado `#C0C0C0` y escala ×1,15;
  - minijefe: aro dorado `#D4AF37` y escala ×1,3;
  - jefe: aro carmesí `#8B0000` con un pulso emisivo y escala según el diseño.
- **Reacciones:** un destello blanco de 0,1 s al recibir daño. Al morir, el cubo cae de lado
  y encoge en 0,5 s.
- **Grupo dormido:** el cubo se ve desaturado al 50 % hasta que se despierta.

### 3.4 Composiciones de jefes y minijefes

| Criatura | Composición |
|---|---|
| **Madre Seda y Grikk** | Caja violeta `#4B2E5C` de 2,4 × 0,9 × 2,0, con 8 cilindros finos de 1,2 m en abanico como patas. Encima, el cubo verde `#5E7F3A` de 0,6 m de Grikk con su esfera emisiva naranja. Aro carmesí común. Al morir Madre Seda, el cubo de Grikk baja al suelo junto a ella |
| **Vaelor** | Cápsula alta (2,0 m) `#2A2633`, con un toro `#3FA7FF` girando a la altura del pecho y una esfera emisiva azul encima. Aro carmesí y partículas azules si es barato |
| **Párroco Hueco** | Cubo hueso, toro dorado pequeño encima (aureola rota) y esfera emisiva azul. Aro dorado |
| **Carcelero Mudo** | Caja hueso de tamaño 2 con 2 toros grises colgando (grilletes) y un cubo achatado encima. Aro dorado |
| **Colmillo Roto** | Cubo verde oscuro ×1,3 con una cuña roja y un prisma blanco roto (colmillo). Aro dorado |
| **Alfa Ceniciento** | Caja gris alargada de tamaño 2 con una cuña roja y 2 esferas emisivas naranjas como ojos. Aro dorado |
| **Matriarca** | Caja rojo óxido de tamaño 4 con una esfera grande detrás (abdomen) y una placa frontal. Aro dorado |

---

## 4. Capacidades de motor que faltan (MEJ propuestas)

Se numeran como `MEJ-CAP1-NN` para no chocar con el backlog del motor (MEJ-001..023). Todas
son propuestas; ninguna toca la calibración de DEC-114 (Prelude).

| MEJ | Qué | Necesaria para | Alternativa sin ella | Prioridad propuesta |
|---|---|---|---|---|
| **MEJ-CAP1-04** | **Constructor de enemigos raza + tipo → actor combat2** y catálogo de bestiario del juego (por ejemplo `game-data/bestiary2.json`) con variantes, tier y fichas añadidas. Es la deuda de DEC-036 (Prelude) y DEC-070 (Prelude) | Todo el bestiario; sustituir `enemies.json` (modelo antiguo) | Ninguna razonable: escribir 37 actores a mano | **Imprescindible** |
| **MEJ-CAP1-07** | Fábrica de sustitutos por primitivas (sección 3) a partir de raza, tipo, tamaño y tier | Ver a los enemigos sin arte | Cápsula de color actual | **Imprescindible** |
| **MEJ-CAP1-06** | Sobrescritura de tamaño por variante (raza de tamaño 1 → minijefe de tamaño 2 o 4) | Carcelero, Alfa y Matriarca | Dejarlos en tamaño 1 | Alta (trivial si se hace con la MEJ-CAP1-04) |
| **MEJ-CAP1-02** | **Umbral de fase de jefe**: al cruzar un `hp_pct_below` declarado, se dispara un evento (cambiar el conjunto de fichas, despertar grupos de la arena, línea de diálogo) | Fases de Madre Seda y de Vaelor | Grupos dormidos por distancia y fases solo en texto | Alta |
| **MEJ-CAP1-08** | Efectos de mapa que actúan sobre el combate: despertar un grupo de encuentro y aplicar un estado o ficha a un actor desde una entidad `switch` o `trap` (catálogo de efectos, DEC-003 (Prelude)) | Braseros de Vaelor y nichos del osario | Despertar por distancia; la debilidad a la luz siempre activa | Media |
| **MEJ-CAP1-01** | Activa **Invocar** (crear un actor en un espacio libre adyacente, con coste en MP) | Invocaciones reales del nigromante | Esbirros colocados de antemano | Baja en el capítulo 1, deseable en el capítulo 2 |
| **MEJ-CAP1-03** | **Jinete y montura** (0 espacios, no tocable cuerpo a cuerpo mientras viva la montura, desmonta al morir ella) | Madre Seda con un Grikk fiel | Opción B (dos actores en la misma casilla) | Baja |
| **MEJ-CAP1-05** | Política de apoyo del enemigo (curar o proteger a un aliado), que hoy está prohibida por DEC-064 (Prelude) y abierta en C-014 | Chamanes y clérigos enemigos que curen | Todos los lanzadores enemigos son ofensivos | Baja (fuera del capítulo 1; enlaza con C-014) |

Fuera de este documento queda el **choque más grande**: el mundo jugable todavía usa el
combate antiguo (`framework/combat/` y `enemies.json`). Nada de este bestiario se juega
hasta que combat2 esté integrado en el mundo. Esa integración es de la hoja de ruta, no del
bestiario.

---

## 5. Modelos 3D necesarios (tarea [3.2])

**Criterios comunes:**
- Estilo low-poly con textura pintada a mano y aspecto oscuro (ver el documento de estilo
  gráfico del capítulo).
- Pivote en los pies y +Z hacia delante.
- Formato glTF 2.0 (`.glb`) en `assets/models/enemies/`, con licencia registrada en
  `LICENSE.md`.

**Animaciones mínimas** de todo modelo: `idle`, `andar`, `ataque`, `golpe`, `muerte`. Los
lanzadores añaden `lanzar`.

**Presupuestos de triángulos:**
- tamaño 1: de 800 a 2.000;
- tamaño 2: de 2.000 a 4.000;
- jefes: de 5.000 a 8.000.

**Reutilizar antes que crear:** las variantes por tipo se resuelven con **accesorios
intercambiables** (armas y escudos montados en el hueso de la mano) y con skins, no con
modelos nuevos.

| ID | Modelo | Descripción | Altura | Triángulos | Animaciones | Variantes / uso | Reutilización | Placeholder |
|---|---|---|---|---|---|---|---|---|
| MOD-001 | Goblin base | Humanoide pequeño y encorvado; cabeza grande, orejas largas, brazos largos y piernas cortas | 0,9 m | 1.200 | base + `lanzar` | merodeador, hondero, acuchillador, chamán (accesorios MOD-030..033) | **`goblin.glb` (Quaternius, CC0)**: se reutiliza tal cual | Cubo `#5E7F3A` |
| MOD-002 | Orco base | Humanoide corpulento con hombros anchos, mandíbula prominente y colmillos | 1,9 m | 1.800 | base | guerrero, berserker, lancero, bruto (accesorios MOD-034..037) | **`orc_bruiser.glb` (CC0)** | Cubo `#3F5A2E` |
| MOD-003 | Esqueleto base | Esqueleto humano con jirones; cuencas para el emisivo azul | 1,8 m | 1.400 | base | soldado, arquero, lancero, guardián (accesorios MOD-038..041) | **`skeleton_archer.glb` (CC0)**; hay que retirar o sustituir la textura «Pirate» | Cubo `#D8D0B8` |
| MOD-004 | Ánima / espectro | Silueta humana sin piernas que se deshace en jirones; ropa moderna insinuada (sudadera, corbata) para el gancho isekai | 1,7 m | 900 | `idle` (flotar), `ataque`, `golpe`, `muerte` (disiparse), `lanzar` | ánima errante, espectro del lamento (grilletes) | Nuevo; `shadow_wraith` nunca tuvo modelo | Cubo `#6FA8DC` alfa 0,5 |
| MOD-005 | Araña gigante | Cefalotórax y abdomen redondo, 8 patas articuladas y quelíceros visibles | 0,7 m (1,2 m de envergadura) | 1.600 | base + `saltar` | tejedora, saltadora (escala ×0,9 y patas ×1,2), escupidora (abdomen ×1,3) | **`cave_spider.glb` (CC0)** | Caja `#4B2E5C` |
| MOD-006 | Cría de seda | El mismo MOD-005 a escala ×0,5, con skin blanquecina | 0,35 m | (MOD-005) | (MOD-005) | — | Escalado de `cave_spider.glb` | Caja blanca pequeña |
| MOD-007 | Hormiga gigante | Tres segmentos, 6 patas, antenas y mandíbulas | 0,8 m (1,4 m de largo) | 1.400 | base | obrera; soldado (cabeza ×1,5 y tenazas serradas: modelo o *blend shape* propio); escupidora (abdomen ×1,4) | Nuevo; candidato a un pack CC0 de insectos, por verificar | Caja `#7A2E1F` |
| MOD-008 | Lobo | Cuadrúpedo flaco, hocico largo y cola baja | 0,9 m a la cruz | 1.200 | base + `aullar` | lobo gris, lobo ceniciento (skin), huargo (×1,3 y collar MOD-042) | Nuevo; candidato: «Wolf» de los packs de animales de Quaternius, **licencia por verificar** | Caja `#6B6B6B` |
| MOD-009 | Diablillo de espina | Humanoide pequeño y delgado, piel de corteza, cuernos de espino, cola y garras largas | 0,8 m | 1.000 | base + `lanzar` | diablillo de espina | Nuevo (o `crypt_guardian.glb`, el «Blue Demon» CC0, escalado ×0,5) | Cubo `#8B1A1A` |
| MOD-010 | Cornudo del bosque | Demonio erguido con astas ramificadas, pezuñas y torso de raíz | 1,7 m | 1.800 | base + `cargar` | cornudo | **`crypt_guardian.glb` (Blue Demon, CC0)** con skin nueva y astas | Cubo `#8B1A1A` con cuña |
| MOD-011 | Fuego fatuo | Núcleo esférico de brasa con cara diminuta; partículas | 0,4 m | 300 + partículas | `idle` (flotar), `lanzar`, `muerte` (apagarse) | fuego fatuo | Nuevo, casi todo shader y partículas | Esfera `fuego_brujo` (`#FF9933`) emisiva |
| MOD-012 | Engendro de zarza | Masa de zarzas de 2 espacios con un corazón rojo palpitante y látigos de espina | 1,8 m | 2.800 | base (la muerte es arder) | engendro | Nuevo | Caja `#3B2A1A` de tamaño 2 |
| MOD-013 | Humano encapuchado | Humano de hábito largo con máscara de hueso | 1,8 m | 1.500 | base + `lanzar` | acólito de Ossaria, saqueador (sin hábito y con capa) | **`enemy_necromancer_acolyte_model.glb` (Monk, CC0)** | Cubo `#8C6A4F` |
| MOD-014 | **Vaelor el Desenterrado** | Humano alto y demacrado, piel gris con costuras, túnica funeraria de 300 años sobre restos de ropa moderna (un reloj de pulsera parado), báculo con una jaula de ánimas | 2,0 m | 6.000 | base + `lanzar`, `lanzar_cono`, `transformar` (fase 3), `muerte_larga` | — | Base posible: `enemy_necromancer_model.glb` (Animated Wizard, **CC-BY**: exige atribución en los créditos) o nuevo | Cápsula y toro (sección 3.4) |
| MOD-015 | **Madre Seda** | Araña colosal con abdomen marcado por un rostro de ojos, patas gruesas y una silla de huesos y seda en el lomo con un hueco para el jinete | 1,6 m de alto, 3,5 m de envergadura | 7.000 | base, `rugir`, `golpe_patas`, `muerte_larga`; punto de anclaje para el jinete | — | Nuevo (no escalar `cave_spider`: no aguanta el tamaño) | Composición de la sección 3.4 |
| MOD-016 | **Grikk Ojoseda** | El goblin MOD-001 con máscara de seda de un solo ojo, capa de capullos y bastón con tótem de araña. Pose sentada | 0,9 m | 1.500 | `idle_montado`, `lanzar_montado`, `caer` (desmonte), base a pie | — | MOD-001 más accesorios y skin | Cubo verde encima de la caja violeta |
| MOD-017 | Párroco Hueco | El esqueleto MOD-003 con sotana podrida, estola, incensario con cadena y aureola rota | 1,8 m | 2.000 | base + `lanzar` | — | MOD-003 más accesorios | Sección 3.4 |
| MOD-018 | Carcelero Mudo | Esqueleto o zombi enorme encorvado, con mandíbula cosida (mudo), grilletes, llavero gigante y delantal de cuero | 2,4 m | 3.000 | base | — | **`enemy_zombie_brute_model.glb` (CC0)** con skin ósea | Sección 3.4 |
| MOD-019 | Colmillo Roto | Orco ×1,2 con un colmillo partido, collar de trofeos y pintura de ceniza | 2,2 m | 2.200 | base + `grito` | — | MOD-002 más accesorios y skin | Sección 3.4 |
| MOD-020 | Alfa Ceniciento | Lobo ×1,6 con melena de ceniza, cicatrices y brasas en los ojos | 1,4 m a la cruz | (MOD-008) | MOD-008 + `aullar` | — | MOD-008 escalado con skin | Sección 3.4 |
| MOD-021 | Matriarca | Hormiga reina con abdomen enorme y translúcido de huevos, alas atrofiadas y cabeza coronada | 2,0 m de alto, 4 m de largo | 5.000 | `idle`, `ataque`, `golpe`, `muerte` (no se desplaza o apenas) | — | Nuevo | Sección 3.4 |
| MOD-030..033 | Accesorios goblin | Espada corta con escudo redondo (ojo de seda), arco corto de hueso, dagas gemelas, bastón de tótem | — | 100-300 c/u | — | — | Nuevo | Marcas de tipo (sección 3.2) |
| MOD-034..037 | Accesorios orco | Hacha y escudo, gran hacha, lanza con banderín, maza de piedra | — | 150-400 c/u | — | — | Nuevo | Marcas de tipo |
| MOD-038..041 | Accesorios esqueleto | Espada oxidada y escudo podrido, arco viejo, lanza con yelmo de Torrenegra, mangual y escudo de costillas | — | 150-400 c/u | — | — | Nuevo | Marcas de tipo |
| MOD-042 | Collar de pinchos | Accesorio del huargo | — | 100 | — | — | Nuevo | — |

**Recuento:** 21 modelos (MOD-001..021) más 13 accesorios (MOD-030..042): 34 piezas. De
ellas, **8 reutilizan un modelo ya presente** en `assets/models/enemies/`.

**NPC visibles:** en el capítulo 1 los NPC no se ven en el mundo. Las casas son fachadas
(DEC-115 (Prelude)) y el diálogo usa un retrato 2D, así que este documento no pide modelos de NPC.
Si el castillo muestra al barón o a la guardia en la sala, irán en el documento de recursos
artísticos.

**Atribución:** si MOD-014 parte de `enemy_necromancer_model.glb`, su licencia CC-BY obliga a
citar a Quaternius en la pantalla de créditos.

---

## 6. Skins y texturas de criaturas (tarea [3.3])

**Criterios comunes:**
- Textura base de 512×512, pintada a mano y en mosaico de atlas. Los jefes van a 1024×1024.
- Filtro lineal con mipmaps.
- Paleta desaturada, con sombras frías y luces cálidas de brasa.
- **Emisivos de azul ánima** `#3FA7FF` en todo lo no-muerto o convocado.
- Rojo brasa `grieta` (`#FF6A2B`) en todo lo demoníaco o corrupto por la Grieta.
- Cada skin lleva textura base y, si tiene emisivo, mapa de emisión.

**Placeholder de toda skin:** el color plano del cubo de su raza (sección 3.1).

| ID | Modelo base | Skin | Paleta (hex) | Desgaste y detalles | Emisivo | Resolución |
|---|---|---|---|---|---|---|
| SKN-001 | MOD-001 | Goblin de la Seda Rota | piel `#5E7F3A`, harapos `#5A4A3A`, seda `#E8E4D8` | Barro hasta las rodillas e hilos de seda enredados | — | 512 |
| SKN-002 | MOD-001 | Goblin acuchillador | piel con pintura blanca `#D8D8D0`, dagas `#6FAF6F` | Rayas de seda pintadas sobre el cuerpo | Brillo leve del veneno en las dagas `#9AD0A0` | 512 |
| SKN-003 | MOD-001 | Chamán de la Seda | túnica `#3A2E40`, máscara `#E8E4D8` | Abalorios de quitina | Ojo de la máscara `fuego_brujo` (`#FF9933`) | 512 |
| SKN-004 | MOD-002 | Orco del clan | piel `#4F6B45`, cuero `#4A3624`, hueso `#CFC6A8` | Cicatrices y pintura de ceniza `#8A8A8A` | — | 512 |
| SKN-005 | MOD-002 | Rabiador orco | piel `#4F6B45` cubierta de ceniza | Torso desnudo con runas de raíz | Ojos `grieta` (`#FF6A2B`) | 512 |
| SKN-006 | MOD-003 | Desenterrado de Vado Ceniza | hueso `#D8D0B8`, mortaja `#9A9484` | Tierra en las juntas y mortaja rasgada | Cuencas `#3FA7FF` | 512 |
| SKN-007 | MOD-003 | Guardia muerta de Torrenegra | hueso `#C8BFA4`, metal `#4A4E54`, tabardo `#1E1E24` | Óxido y emblema de la torre negra | Cuencas `#3FA7FF` | 512 |
| SKN-008 | MOD-003 | Guardián osario | hueso `#BFB49A`, osario `#8E8676` | Costillas soldadas con plata ennegrecida | Cuencas y grietas `#3FA7FF` | 512 |
| SKN-009 | MOD-004 | Ánima errante | `#6FA8DC` translúcido, núcleo `#3FA7FF` | Ropa moderna desvaída (sudadera, corbata, bata de hospital) | Todo el cuerpo, intensidad 0,6 | 512 + máscara de transparencia |
| SKN-010 | MOD-004 | Espectro del lamento | `#5A7FA8` translúcido | Grilletes fantasma y túnica de preso | `#3FA7FF` | 512 |
| SKN-011 | MOD-005 | Tejedora | `#4B2E5C`, pelo `#2E1F38` | Seda pegada a las patas | — | 512 |
| SKN-012 | MOD-005 | Saltadora | `#3A2440` con bandas `#8A2E2E` | Patas largas y lustrosas | — | 512 |
| SKN-013 | MOD-005 | Escupidora | `#4B2E5C`, abdomen `#9AB86A` | Abdomen translúcido | Abdomen `#B8E07A`, tenue | 512 |
| SKN-014 | MOD-006 | Cría de seda | `#E0DCD0` | Casi sin pelo y de aspecto húmedo | — | 256 |
| SKN-015 | MOD-007 | Obrera | coraza `#5A3A24`, juntas `#2A1E16` | Tierra y polvo de plata `#B8B8C0` | — | 512 |
| SKN-016 | MOD-007 | Soldado | coraza `#7A2E1F` | Tenazas mellas y cicatrices | — | 512 |
| SKN-017 | MOD-007 | Escupeácido | coraza `#5A3A24`, abdomen `#C8B040` | Ácido que gotea | Abdomen `#E0D060`, tenue | 512 |
| SKN-018 | MOD-008 | Lobo gris | `#6B6B6B`, vientre `#9A9A9A` | Costillas marcadas | — | 512 |
| SKN-019 | MOD-008 | Lobo ceniciento | `#4A4A48` con vetas `#8A8A84` | Pelaje quemado | Ojos y grietas `grieta` (`#FF6A2B`) | 512 |
| SKN-020 | MOD-008 | Huargo | `#3A3530`, collar `#4A4E54` | Cicatrices de arnés | — | 512 |
| SKN-021 | MOD-009 | Diablillo de espina | corteza `#8B1A1A` a `#5A2A1A`, espinos `#C8B07A` | Savia que rezuma | Ojos `grieta` (`#FF6A2B`) | 512 |
| SKN-022 | MOD-010 | Cornudo del bosque | corteza `#5A2A1A`, astas `#3B2A1A`, musgo `#4F6B45` | Raíces y musgo | Pecho agrietado `grieta` (`#FF6A2B`) | 512 |
| SKN-023 | MOD-011 | Fuego fatuo | núcleo `#FFB060` y halo `grieta` (`#FF6A2B`) | — | Total | 256 + partículas |
| SKN-024 | MOD-012 | Engendro de zarza | zarza `#3B2A1A`, hojas `#2E3A24` | Espinas claras `#C8B07A` | Corazón `#D0302B` con pulso | 1024 |
| SKN-025 | MOD-013 | Acólito de Ossaria | hábito `#5A5A60`, máscara `#D8D0B8` | Ceniza en el bajo del hábito | Candil `#3FA7FF` | 512 |
| SKN-026 | MOD-013 | Saqueador | capa `#4A3E30`, cuero `#5A4030` | Barro | — | 512 |
| SKN-027 | MOD-014 | **Vaelor** | piel `#8A8A86`, túnica `#2A2633`, oro viejo `#8C7A3A` | Costuras en la piel, reloj de pulsera (detalle isekai) y polvo de tumba | Jaula del báculo, ojos y costuras `#3FA7FF` | 1024 |
| SKN-028 | MOD-015 | **Madre Seda** | `#3A2244` a `#4B2E5C`, abdomen con «ojos» `#E8E4D8`, silla de hueso `#CFC6A8` | Seda colgante y cicatrices antiguas | Los ojos del abdomen, tenues, `#B8A0E0` | 1024 |
| SKN-029 | MOD-016 | **Grikk Ojoseda** | piel `#5E7F3A`, capa de capullos `#E8E4D8` | Ojo de seda cosido en la máscara | Ojo `fuego_brujo` (`#FF9933`) | 512 |
| SKN-030 | MOD-017 | Párroco Hueco | hueso `#D8D0B8`, sotana `#2A2420`, estola `#6A1A1A` | Cera derretida y ceniza | Incensario y cuencas `#3FA7FF` | 512 |
| SKN-031 | MOD-018 | Carcelero Mudo | carne y hueso `#9A9080`, delantal `#4A3624`, hierro `#3A3A3E` | Cosidos en la mandíbula y óxido | Cuencas `#3FA7FF` | 512 |
| SKN-032 | MOD-019 | Colmillo Roto | piel `#4F6B45`, trofeos `#CFC6A8`, pintura `#8A8A8A` | Colmillo partido y cicatrices | — | 512 |
| SKN-033 | MOD-020 | Alfa Ceniciento | `#4A4A48`, melena `#8A8A84` | Melena quemada | Ojos `grieta` (`#FF6A2B`) | 512 |
| SKN-034 | MOD-021 | Matriarca | coraza `#7A2E1F`, abdomen `#D8C8A0` translúcido | Huevos visibles | Abdomen `#F0E0B0`, tenue | 1024 |
| SKN-035 | MOD-030..042 | Atlas de accesorios | metales `#4A4E54` y `#6A5A40`, maderas `#5A4030`, hueso `#CFC6A8` | Óxido y mellas | Dagas venenosas `#9AD0A0` | 1024 (atlas compartido) |
| SKN-036 | Todas | Material de efecto «despertar» | `#3FA7FF` | Destello de 0,3 s al despertar un grupo dormido | Total | Shader, sin textura |

**Recuento:** 36 entradas: 34 skins de modelo y atlas, más 2 de efecto o atlas compartido.

---

## 7. Decisiones

### 7.1 Decisiones medias y altas que propone este documento (a registrar si se aprueban)

| Propuesta | Nivel | Qué |
|---|---|---|
| DEC-P1 | alta | El bestiario del juego se define en un catálogo combat2 (raza + tipo + variante) y sustituye a `enemies.json`; el modelo antiguo deja de usarse en el capítulo 1 |
| DEC-P2 | media | Ningún enemigo del capítulo 1 lleva activas de apoyo efectivas ni `destruir_no_muerto`; los lanzadores enemigos son de tipo mago (consecuencia de DEC-064 (Prelude)) |
| DEC-P3 | alta | Razas nuevas `diablillo` y `zarzal` (familia demonio, salda la deuda de DEC-070 (Prelude)) y `humano` (solo enemigos) |
| DEC-P4 | media | Madre Seda y Grikk son dos actores en la misma casilla (tamaños 2 + 1), sin montura en el motor |
| DEC-P5 | media | Los esbirros de jefe se colocan de antemano y se despiertan (no hay invocación en el capítulo 1) |
| DEC-P6 | media | Sistema de sustitutos por primitivas (sección 3) como contrato visual hasta que llegue el arte; el color es por raza y la forma superior por tipo |

### 7.2 Decisiones pendientes para Miki

- **D-BES-1.** ¿Se aprueban las razas nuevas `diablillo`, `zarzal` y `humano` (fichas y
  rangos de la sección 1.8 y 1.9)? DECISION: OK
- **D-BES-2.** ¿Madre Seda y Grikk como dos actores (opción B), o se quiere ya la montura
  (MEJ-CAP1-03)?  DECISION: OK
- **D-BES-3.** ¿Qué MEJ entran en el capítulo 1? Recomendación: 04, 07 y 06
  imprescindibles; 02 y 08 sí, por el sabor de los jefes; 01, 03 y 05 para después.  DECISION:  OK a la recomendación
- **D-BES-4.** Familia de Vaelor: `humanoide` (lo recomendado; no regala ventaja a las fichas
  de cazador) o `no_muerto` (encaja con la estética, pero `destruir_no_muerto` y
  `eliminador_no_muerto` le harían efecto).  DECISION: Ok a la recomendación
- **D-BES-5.** Los Q, HP y MP de este documento se miden con CombatLab encuentro a encuentro
  y los elige Miki. Confirmar que **medir el capítulo no es reabrir el balance** de
  Pre-Alfa-1 (DEC-114 (Prelude)): no se toca ninguna ficha ni terna calibrada, solo se fijan las
  vidas y las Q del contenido nuevo.  DECISION: OK
- **D-BES-6.** ¿Se acepta la ropa moderna en las ánimas y el reloj de Vaelor como lenguaje
  visual del isekai oscuro?  DECISION: OK
