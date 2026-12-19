---
id: ESP-008
type: especificacion
title: "La Senda: diseño del modo roguelite"
status: borrador
tags: [especificacion, plan, diseno-de-juego, roguelite, ola-3, unjugador]
relations:
  refines: [ESP-007]
  traces_to: [REQ-040, REQ-041, REQ-042, REQ-052]
  depends_on: [DEC-008, DEC-036, DEC-043, DEC-044, DEC-045]
  related: [ESP-009, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-059, DEC-060, DEC-061, DEC-005, DEC-038, DEC-048, DEC-053]
---

# ESP-008 — La Senda: diseño del modo roguelite

> Propuesta de diseño de la mejora O3-1 del roadmap ([[ESP-007]]). Versión visual: [ESP-008-la-senda-diseno.html](ESP-008-la-senda-diseno.html). El plan de implementación y los encargos para los agentes están en [[ESP-009]]. Estado: **borrador pendiente de la revisión de Miki**; nada de esto está implementado.

## 1. La idea en una frase

**Tres días, una compañía, un camino.** Diriges una compañía pequeña por una senda de batallas encadenadas que dura varios días con sus noches. El reloj no se para nunca: marchar, combatir y descansar gastan horas, y la luz con la que empieza cada batalla (día, crepúsculo o noche) cambia lo que valen tus unidades, tus armas y tus rivales. Entre combate y combate reclutas, compras, descansas y decides por dónde seguir y a qué hora quieres llegar. Si pierdes una batalla, la senda termina.

El «día perfecto» que da nombre al juego es un día de la senda con al menos dos batallas ganadas y ninguna unidad caída. La meta mayor es la **senda perfecta**: vencer al jefe final antes del plazo con todos los días perfectos.

Una senda completa dura entre 50 y 70 minutos de juego: 15 paradas, de las que 9 o 10 son batallas de 3 a 5 minutos.

## 2. Análisis: por qué un roguelite y por qué aquí

### 2.1 Qué le falta hoy al juego

| Hoy hay | Falta |
|---|---|
| Partidas sueltas (práctica, reto diario, puzles, en línea) | Un motivo para encadenar partidas y volver mañana |
| Rangos y crecimiento por clase de unidad en el motor | Un sitio donde el jugador **vea crecer** a sus unidades |
| Coste en puntos calibrado con duelos de IA ([[DEC-038]]) | Una economía donde ese coste sea un **precio** |
| Cinco perfiles de IA con nombre ([[DEC-045]]) | Rivales que se recuerden: élites y jefes |
| Apoyos con aura, armas y hechizos en datos | Decisiones de **construcción** de ejército a largo plazo |
| Semilla determinista ([[DEC-008]]) | Partidas largas reproducibles y compartibles |

### 2.2 Qué se espera de un roguelite táctico

Lo que hace funcionar al género (Slay the Spire, FTL, Into the Breach, Darkest Dungeon, Wildermyth) y cómo lo cubre esta propuesta:

| Expectativa del género | Respuesta de La Senda |
|---|---|
| Partidas cortas y completas, con final | Tres actos y un jefe final en torno a una hora |
| Cada partida es distinta | Mapa de la senda, rivales, botín y encuentros salen de la semilla |
| Decisiones con consecuencias que se arrastran | Las heridas, las cicatrices, las penalizaciones y el reloj de la senda pasan de una batalla a la siguiente |
| Construir una combinación propia | Enseñanzas (armas, hechizos y apoyos), reliquias y una compañía pensada para una luz |
| Riesgo que se elige | Pactos, marchas nocturnas y acampadas al raso, con su probabilidad a la vista |
| Perder duele, pero enseña | La derrota termina la senda; la crónica guarda lo conseguido y desbloquea variedad |
| «Una más» | Semilla compartible, senda del día y ascensiones |

### 2.3 Lo que solo PerfectDay puede hacer

1. **El tiempo ya es la moneda del combate** (la pila de activación y las UT). La Senda lo convierte también en la moneda del viaje: el **reloj de la senda**, con sus días y sus noches.
2. **El motor es determinista**: una senda entera se reproduce con su semilla y se podrá validar en el servidor reproduciéndola (O3-4).
3. **Hay un simulador de IA contra IA**: el balance no se adivina, se mide con miles de sendas simuladas antes de que la juegue una persona.
4. **El contenido es data-driven y hay un catálogo compartido**: las unidades que publican los jugadores podrán aparecer como mercenarios o rivales (fase posterior).

### 2.4 Datos medidos que condicionan el diseño

Medido con `simulate()` en los tres mapas (40 semillas por caso, IA equilibrada contra sí misma):

| Enfrentamiento | Duración (UT, p10 / mediana / p90) | Gana el bando A | Supervivientes del ganador |
|---|---|---|---|
| 3 contra 3, costes parejos | 30 / 41–49 / 61 | 72–88 % | 1,9–2,3 de 3 |
| 3 contra 2 (31 contra 20 puntos) | 37 / 42–49 / 71 | 65–80 % | 1,8–1,9 de 3 |
| 5 contra 5 | 47 / 63–66 / 93 | 28–35 % | 1,6–2,3 de 5 |

Dos conclusiones mandan sobre todo lo demás:

- **El combate es muy letal**: quien gana una batalla pareja pierde por el camino un tercio de sus unidades, o más. Una muerte definitiva en cada caída hundiría la senda en dos batallas. Por eso las unidades **caen**, no mueren (§6).
- **Una batalla dura alrededor de una hora de reloj** si 1 UT es 1 minuto (valor de partida de la conversión, §7.1). Con marchas de unas dos horas entre paradas, un acto de cinco paradas ocupa unas 14 horas: de sol a sol. Esa coincidencia es la base del reloj de la senda (§7): un acto por día, y la noche para decidir si se duerme o se sigue.

## 3. Pilares de diseño

| Pilar | Qué significa | Qué descarta |
|---|---|---|
| **P1. El tiempo es la moneda, también fuera del combate** | Cada UT de batalla, cada marcha y cada descanso mueven el reloj de la senda, y la hora decide con qué luz se lucha | Curar gratis esperando; batallas eternas sin coste; un día y una noche que solo sean decorado |
| **P2. La compañía tiene historia** | Unidades con nombre propio, galones, cicatrices y epitafio | Unidades intercambiables; muerte instantánea sin aviso |
| **P3. Se construye con piezas que ya conoces** | Armas, hechizos y apoyos del catálogo; nada de reglas nuevas en el núcleo | Cartas, maná u otros sistemas ajenos al juego |
| **P4. Cabe en una sentada y se puede repetir** | 50–70 minutos, guardado automático, semilla compartible | Campañas de varias horas; progreso que se compra jugando más |

## 4. El bucle de juego

```mermaid
flowchart LR
  A[Elegir compañía] --> B[Mapa de la senda:<br/>elegir la siguiente parada]
  B --> C{Tipo de parada}
  C -->|Batalla, élite o jefe| D[Desplegar y combatir]
  D -->|Derrota| Z[Fin de la senda:<br/>crónica y puntuación]
  D -->|Victoria| E[Caídos, heridas y galones]
  E --> F[Botín: elegir 1 de 3]
  F --> G[Ascensos: elegir atributos]
  B -->|Antes de marchar| K[Descansar:<br/>alto o acampar]
  K --> B
  C -->|Campamento| H[Descansar o entrenar]
  C -->|Mercado| I[Reclutar, comprar, curar]
  C -->|Encrucijada| J[Encuentro con decisión]
  G --> B
  H --> B
  I --> B
  J --> B
  B -.->|De noche o al raso| M[Mal encuentro]
  M -.-> B
  G -->|Jefe del tercer acto vencido| Z
```

Tres bucles encajados:

| Bucle | Duración | Decisión central |
|---|---|---|
| **Activación** (ya existe) | Segundos | ¿Muevo, golpeo, espero o cargo? Cada opción cuesta UT |
| **Batalla** (ya existe) | 3–5 minutos | ¿A quién expongo y a quién remato primero? |
| **Senda** (nuevo) | 50–70 minutos | ¿Por dónde voy, a qué hora llego, cuándo duermo, a quién despliego y en qué gasto? |

## 5. Estructura de la senda

### 5.1 Actos y paradas

- Tres **actos**: La Marca, El Paso y La Ciudadela. Un acto es un tramo del mapa, no un día: lo normal es recorrer un acto por día, pero quien descansa mucho tarda más y quien fuerza la marcha tarda menos.
- Cada acto tiene 4 **etapas** con 2 o 3 paradas cada una y termina en un **jefe**. El jugador pisa una parada por etapa: 5 paradas por acto, 15 por senda.
- Desde cada parada se puede avanzar a 1 o 2 paradas de la etapa siguiente (las contiguas). El mapa completo del acto se ve desde el principio: planificar la ruta es parte del juego.
- Cada camino entre dos paradas es una **marcha** con una duración visible: 90, 120 o 150 minutos, sorteada con la semilla. El mapa enseña a qué hora y con qué luz se llegaría a cada parada conectada.

### 5.2 Tipos de parada

| Parada | Qué pasa | Recompensa | Peso al generar |
|---|---|---|---|
| **Batalla** | Combate contra un ejército generado por presupuesto | Provisiones + botín a elegir entre 3 | 45 % |
| **Élite** | Combate contra un rival con nombre (perfil de IA y ejército temático), un 25 % más caro | Provisiones + una elección entre 3: dos reliquias y un pacto | 12 % |
| **Encrucijada** | Encuentro breve con 2 o 3 opciones | Según la opción | 18 % |
| **Campamento** | Sitio seguro para descansar a mitad de precio, o para entrenar (§8.3) | — | 12 % |
| **Mercado** | Reclutar, comprar reliquias y enseñanzas, curar, quitar penalizaciones | — | 13 % |
| **Jefe** | Combate de fin de acto contra un rival con nombre | Provisiones + una elección entre 3 (dos reliquias y un pacto) + toda la compañía recupera el 30 % de sus PV máximos + se quita una maldición | Fijo |

Reglas del generador (deterministas, con la semilla):

1. La primera etapa de cada acto es siempre de batallas.
2. La cuarta etapa de cada acto tiene al menos un campamento (descanso antes del jefe).
3. No hay élites en la primera etapa del primer acto.
4. Ningún camino tiene dos paradas seguidas sin combate.
5. Todo camino de un acto pasa por al menos 2 batallas además del jefe.

### 5.3 Rivales

- **Presupuesto del rival** por parada global n (de 1 a 15): `20 + 6·(n − 1)` puntos (104 en el jefe final). Las élites multiplican por 1,25. El ejército rival se elige como en el reto diario: el más caro de 8 candidatos válidos para ese presupuesto ([[DEC-043]]).
- **Rango máximo rival**: 2 en el primer acto, 3 en el segundo y 4 en el tercero; el jefe final lleva un héroe de rango 5.
- **El presupuesto no depende de la fuerza del jugador**: jugar bien se nota. La dificultad sube con la senda, no con tu compañía.
- **La luz también cuenta para el rival**: sus unidades tienen la misma afinidad de luz que las tuyas (§7.3). Además, en las batallas que empiezan de noche los candidatos rivales se sortean con peso doble para las unidades nocturnas: de noche salen los que cazan de noche.
- **Élites**: los cuatro perfiles de IA con carácter, cada uno con ejército temático.

| Élite | Perfil de IA | Ejército temático | Qué enseña a contrarrestar |
|---|---|---|---|
| La Furia | Agresiva | Goliath, asesinos y soldados, sin sanadores | Aguantar el primer choque |
| La Guardiana | Prudente | Lanceros en muro de escudos, curandero y druida | Romper formaciones y cortar la curación |
| La Cazadora | Cazadora | Arqueros y asesinos | Proteger a tus sanadores |
| La Hechicera | Hechicera | Magos con escolta de goliath | Cerrar distancias y gastarle los PM |

- **Jefes**: los de los actos primero y segundo son dos de las cuatro élites, elegidas por la semilla, con un rango más y un 25 % más de presupuesto que una élite normal. El jefe del tercer acto es siempre **La Estratega** (perfil equilibrado): un héroe de rango 5 con los tres apoyos del catálogo en su formación. Pasado el plazo, La Estratega y todos los rivales llegan reforzados (§7.5).

### 5.4 Modificadores de batalla

Algunas batallas llevan una condición, visible antes de entrar. Todas se resuelven ajustando atributos o PV iniciales, sin tocar el núcleo de reglas:

| Modificador | Efecto |
|---|---|
| Emboscada | Las unidades rivales tienen +2 de iniciativa en esta batalla |
| Barro | Todas las unidades tienen −1 de movimiento (mínimo 1) |
| Moral alta | Tu compañía tiene +1 de ataque en esta batalla |
| Enemigo exhausto | Las unidades rivales empiezan con un 25 % menos de PV |
| Refuerzos | El rival lleva una unidad más: la más barata del catálogo, a rango 1 |

## 6. La compañía

### 6.1 Composición

- Al empezar se elige **una de tres compañías** de 3 unidades de rango 1. Las compañías más caras en puntos empiezan con menos provisiones (70 menos su coste).

| Compañía | Unidades | Estilo | Luz | Coste | Provisiones iniciales |
|---|---|---|---|---|---|
| La Guardia | Soldado, Lancero, Curandero | Formación con apoyos; la más fácil | Diurna: rinde de día y sufre de noche | 31 | 39 |
| Los Cazadores | Arquero, Asesino, Druida | Distancia y estados alterados | Mixta: siempre hay alguien en su luz | 43 | 27 |
| El Círculo | Mago, Asesino, Goliath | Magia y emboscada con un muro delante | Nocturna: quiere llegar de noche a las batallas | 50 | 20 |

- La compañía tiene como máximo **6 unidades** y despliega como máximo **5** por batalla. El despliegue es manual dentro de la zona de despliegue, con despliegue automático como atajo.
- Como en las partidas normales, solo puede haber **un héroe** (rango 5).

### 6.2 Qué recuerda cada unidad

| Dato | Para qué |
|---|---|
| Nombre propio (generado con la semilla) | Que el jugador la reconozca y le duela perderla |
| Rango y atributos | Persisten y crecen durante la senda |
| Galones | Experiencia para subir de rango |
| Heridas | PV perdidos que se arrastran a la siguiente batalla |
| Cicatrices (0 a 2) | Penalizaciones permanentes; la tercera es la muerte |
| Aflicciones (0 a 2) | Penalizaciones temporales (§6.7) |
| Afinidad de luz | La que marca la tabla para esa unidad (§7.3) |
| Enseñanzas | Armas, hechizos o apoyo aprendidos |
| Historial | Batallas, bajas causadas, veces que fue la más valiosa |

### 6.3 Heridas, caídas, cicatrices y muerte

- **Heridas**: los PV perdidos no se recuperan solos. Todo porcentaje de curación o de retorno se calcula sobre los PV máximos de la unidad, y los PV nunca superan ese máximo. La unidad empieza la siguiente batalla con los PV con los que acabó la anterior. Los PM sí se recuperan enteros.
- **Caída**: una unidad eliminada en una batalla **que se gana** no muere: la compañía la recoge y vuelve con el 25 % de sus PV.
- **Cicatriz**: si la unidad que cae había empezado la batalla **malherida** (menos de la mitad de sus PV), además se lleva una cicatriz: −1 permanente a un atributo, elegido con la semilla.

| Cicatriz | Efecto |
|---|---|
| Cojera | −1 de movimiento |
| Brazo roto | −1 de ataque |
| Costilla hundida | −1 de vitalidad |
| Susto en el cuerpo | −1 de iniciativa |

- **Suelo**: una cicatriz nunca baja un atributo que ya vale 1; si el sorteo cae en uno así, se pasa a la siguiente cicatriz de la tabla, y si ninguna puede aplicarse cuenta como cicatriz sin efecto. Ningún modificador deja un atributo por debajo de 1.
- **Muerte**: una unidad con 2 cicatrices que debería recibir la tercera muere de forma definitiva y pasa a la crónica con su epitafio.
- **Derrota**: si la compañía pierde la batalla, la senda termina.

La regla que el jugador debe aprender es una sola: **caer estando en forma es un susto; caer estando malherida deja marca**. De ahí salen las decisiones de rotar unidades, descansar y comprar vendas.

### 6.4 Galones y ascensos

- **Galones**: +1 por batalla ganada a cada unidad desplegada; +1 más a la unidad más valiosa del informe de batalla ([[DEC-044]]); +1 más a todas las desplegadas si era élite o jefe. Las unidades que se quedan en la reserva no ganan galones.
- **Umbrales**: rango 2 con 2 galones, rango 3 con 5, rango 4 con 9 y rango 5 (héroe) con 14.
- **Ascenso**: al subir de rango la unidad recibe los puntos de atributo que marca el catálogo (2, 2, 2 y 4). Por cada punto, el jugador **elige entre 2 atributos** sorteados con los pesos de crecimiento de su clase de unidad. La clase marca la tendencia y el jugador decide.

### 6.5 Enseñanzas: construir con el catálogo

Una enseñanza modifica una unidad concreta de la compañía:

| Enseñanza | Efecto | Límite |
|---|---|---|
| Arma | La unidad aprende un arma más del catálogo | Máximo 4 acciones por unidad |
| Hechizo | La unidad aprende un hechizo; lo lanza con sus propios PM (100 PM por punto de AM) | Máximo 4 acciones por unidad |
| Apoyo | La unidad gana un apoyo con aura, o cambia el que tenía | Un apoyo por unidad |

Las **enseñanzas de luz** (§7.4) son enseñanzas cuyo efecto cambia con la luz de la batalla.

Con el catálogo actual ya salen combinaciones con carácter: un lancero con arco, un goliath que cura una vez por batalla, o tres auras distintas alrededor de un arquero. Cada arma, hechizo o apoyo nuevo que entre en el catálogo amplía La Senda sin tocar su código.

### 6.6 Reliquias

Una reliquia es un objeto que lleva **la compañía**, no una unidad: su efecto vale para todo el ejército o para toda la senda mientras se tenga. No hay límite de reliquias. Sus efectos se limitan a familias que no necesitan reglas nuevas en el núcleo: atributos al desplegar, curación entre batallas, economía, galones y reloj de la senda.

Hay tres clases de reliquia:

| Clase | Cómo llega | Se puede quitar |
|---|---|---|
| **Reliquia** | Botín de élite o jefe, mercado, encuentros | No hace falta: solo ayuda |
| **Pacto** | Se ofrece a sabiendas en élites y encuentros: una ventaja fuerte con una contrapartida | No: quien lo acepta carga con él toda la senda |
| **Maldición** (reliquia maldita) | Malos encuentros y opciones de riesgo marcadas (§8.5) | Sí: 20 provisiones en un mercado, vencer a un jefe o el encuentro «La ermita» |

Reliquias:

| Reliquia | Familia | Efecto |
|---|---|---|
| Piedra de afilar | Atributos | +1 de ataque a soldados, lanceros y goliaths |
| Botas de marcha | Atributos | +1 de movimiento a las unidades con movimiento 2 o menos |
| Reloj de arena | Atributos | +1 de iniciativa a todas tus unidades |
| Estandarte de la compañía | Atributos | +1 de defensa a tus unidades de rango 3 o más |
| Amuleto del novato | Atributos | +1 de vitalidad a tus unidades de rango 1 |
| Grimorio | Atributos | +1 de AM a las unidades que tengan algún hechizo |
| Cantimplora | Curación | Tras cada batalla ganada, toda la compañía recupera un 15 % de sus PV |
| Vendajes de campaña | Curación | Las unidades caídas vuelven con el 50 % de sus PV en lugar del 25 % |
| Bolsa del intendente | Economía | +4 provisiones por batalla ganada |
| Olla de campaña | Economía | Los descansos cuestan la mitad de provisiones |
| Cuerno de guerra | Galones | La unidad más valiosa gana 2 galones extra en lugar de 1 |
| Farol | Luz | Tus unidades diurnas no pierden su atributo de luz de noche |
| Capa de medianoche | Luz | Tus unidades nocturnas no pierden su atributo de luz de día |
| Gallo de la compañía | Luz | En las batallas que empiezan en el crepúsculo, +1 de iniciativa a todas tus unidades |
| Reloj de sol | Reloj | Las marchas duran 30 minutos menos |
| Brasero | Reloj | Acampar al raso no tiene riesgo de mal encuentro |
| Clepsidra | Conversión | Cada UT de batalla vale la mitad de minutos: las batallas casi no gastan día |

Pactos:

| Pacto | Ventaja | Contrapartida |
|---|---|---|
| Corona del eclipse | De noche, +1 de ataque a todas tus unidades | De día, −1 de ataque a todas tus unidades |
| Tambor de marcha forzada | Las marchas duran la mitad | Cada marcha quita un 5 % de sus PV a toda la compañía (nunca por debajo de 1 PV) |
| Cáliz del usurero | +8 provisiones por batalla ganada | Curar en el mercado cuesta el doble |
| Reloj del coloso | +1 de ataque y +1 de defensa a todas tus unidades | Cada UT de batalla vale el doble de minutos |

Maldiciones:

| Maldición | Efecto mientras dure |
|---|---|
| Bolsa agujereada | −3 provisiones por batalla ganada |
| Estandarte roto | −1 de iniciativa a todas tus unidades |
| Reloj maldito | Las marchas duran 30 minutos más |
| Arena espesa | Cada UT de batalla vale un 50 % más de minutos |
| Raciones podridas | Los descansos curan la mitad |
| Luna de sangre | De noche, las unidades rivales tienen +1 de ataque |
| Mal de ojo | Las unidades caídas vuelven con el 10 % de sus PV |

Como máximo se cargan 2 maldiciones a la vez: una tercera sustituye a la más antigua. Si coinciden Vendajes de campaña y Mal de ojo, vale el porcentaje menor.

### 6.7 Aflicciones

Una aflicción es una penalización **temporal de una unidad**. No es una cicatriz: la cicatriz es permanente y sale de caer malherida; la aflicción sale de un mal encuentro o de la vigilia y se pasa sola.

| Aflicción | Efecto | Dura |
|---|---|---|
| Fiebre | Empieza cada batalla con un 25 % menos de los PV que tuviera; la pérdida es una herida más y cuenta para estar malherida | 2 batallas |
| Torcedura | −1 de movimiento | 2 batallas |
| Miedo a la oscuridad | −2 de ataque en las batallas que empiezan de noche | 3 batallas |
| Deslumbrada | −2 de ataque en las batallas que empiezan de día | 3 batallas |
| Agotamiento | −1 de iniciativa | Mientras dure la vigilia (§7.6); no ocupa hueco de aflicción |
| Desánimo | No gana galones por ninguna vía (batalla, botín ni entrenamiento) | 2 batallas |

- La duración cuenta **batallas ganadas por la compañía**, se despliegue o no la unidad: dejarla en la reserva hasta que se le pase es una decisión válida.
- Una unidad tiene como máximo 2 aflicciones; con 2, no recibe más.
- Se quitan antes de tiempo en el mercado (8 provisiones cada una) o acampando en una parada de campamento, que quita una a cada unidad.
- Como todo modificador, ninguna deja un atributo por debajo de 1.

## 7. El reloj de la senda: días, noches y luz

La mecánica que distingue a La Senda de cualquier otro roguelite táctico. La senda tiene un reloj que no se para y que recorre varios días con sus noches. El jugador no puede detenerlo: solo decide en qué lo gasta y a qué hora quiere llegar a cada batalla.

### 7.1 Dos relojes enganchados

| Reloj | Dónde se ve | En qué se mide | Estado |
|---|---|---|---|
| Reloj de partida | Dentro de la batalla, como hoy | UT: mover 10, atacar 12, lanzar un hechizo 8, esperar 5. Una batalla termina con el reloj entre 40 y 90 UT | Ya existe; no cambia |
| Reloj de la senda | En la cabecera de todas las pantallas de la senda | Día de calendario (cambia a las 00:00), hora y minutos: «Día 2 · 17:40» | Nuevo |

La senda empieza el **día 1 a las 06:00**. Tres cosas mueven el reloj de la senda:

| Qué | Cuánto avanza |
|---|---|
| **Marchar** de una parada a la siguiente | La duración del camino: 90, 120 o 150 minutos |
| **Combatir** | Las UT que marcaba el reloj de partida al terminar, multiplicadas por la **conversión** (valor de partida: 1 UT = 1 minuto) |
| **Descansar** | 2 horas un alto; hasta el alba o hasta el ocaso si se acampa (§8.3) |

Ejemplo: son las 09:10 del día 1. La marcha hasta la batalla dura 120 minutos: se llega a las 11:10. La batalla termina con el reloj de partida en 52 UT: pasan a ser las 12:02.

Un acto sin descansos ocupa unas 14 horas (5 marchas, 3 o 4 batallas): quien sale al alba llega al jefe del acto con el sol poniéndose.

**La conversión no es fija.** Cuántos minutos vale 1 UT es un número de los datos, no una regla: se parte de 1 y el simulador mide también 2, 3 y 5 antes de cada prueba. Con 5, una batalla de 52 UT son más de cuatro horas: cada combate se come media jornada, la senda recorre más días y jugar rápido pesa mucho más. El plazo se ajusta con la conversión elegida. Todos los ejemplos de este documento usan 1.

Además, la conversión es una palanca de juego: hay **reliquias de conversión** que la cambian y, con ella, toda la senda (§6.6).

### 7.2 Franjas y luz

El día de 24 horas se divide en cuatro **franjas**, que dan tres **luces**:

| Franja | Horas | Luz |
|---|---|---|
| Alba | 06:00 a 08:00 | Crepúsculo |
| Día | 08:00 a 18:00 | Día |
| Ocaso | 18:00 a 20:00 | Crepúsculo |
| Noche | 20:00 a 06:00 | Noche |

**La luz de una batalla es la del minuto en que empieza** y no cambia mientras dura. Antes de entrar se sabe siempre con qué luz se va a luchar: el mapa enseña la hora de llegada a cada parada y la pantalla previa a la batalla repite la luz y sus efectos.

### 7.3 Afinidad de luz

Cada unidad del catálogo tiene una **afinidad de luz** y un **atributo de luz**. Vale igual para tu compañía y para el rival. Se asigna por unidad y no por clase porque en el catálogo el druida y el curandero comparten clase; una unidad sin entrada en la tabla es neutra.

| Afinidad | En su luz | En la luz contraria | En el resto |
|---|---|---|---|
| Diurna | De día: +1 a su atributo de luz | De noche: −1 a su atributo de luz | Nada |
| Nocturna | De noche: +1 a su atributo de luz | De día: −1 a su atributo de luz | Nada |
| Crepuscular | En el crepúsculo: +2 a su atributo de luz y +1 de iniciativa | — | Nada |
| Neutra | — | — | Nada |

| Unidad | Afinidad | Atributo de luz |
|---|---|---|
| Soldado | Diurna | Ataque |
| Lancero | Diurna | Defensa |
| Arquero | Diurna | Ataque |
| Curandero | Diurna | AM |
| Asesino | Nocturna | Ataque |
| Mago | Nocturna | AM |
| Druida | Crepuscular | AM |
| Goliath | Neutra | — |

Ningún ajuste de luz toca la vitalidad, para que los PV máximos no dependan de la hora. La afinidad se aplica como un ajuste de atributos al empezar la batalla, igual que los modificadores de batalla (§5.4): no toca el núcleo de reglas. La tabla vive en datos.

Qué implica para el jugador:

1. **La hora de llegada es una decisión.** Con La Guardia conviene luchar de día; con El Círculo, de noche. El camino corto o el largo, un alto de dos horas o acampar hasta el ocaso sirven para llegar con la luz que te conviene.
2. **La compañía se construye pensando en la luz.** Una compañía toda diurna es fuerte de día y vulnerable si la noche la alcanza lejos de un campamento; una mixta nunca brilla y nunca se hunde.
3. **El rival también cambia.** Un ejército de asesinos y magos es otro rival a mediodía que a medianoche. Elegir cuándo se le ataca es parte de la batalla.

### 7.4 Armas, hechizos y apoyos de luz

Son **enseñanzas de luz** (§6.5): versiones de un arma, hechizo o apoyo del catálogo cuyos números cambian con la luz de la batalla. Se construyen en el catálogo derivado de la senda ([[DEC-057]]), que se genera para cada batalla con su luz; el catálogo del juego no se toca.

| Enseñanza de luz | Tipo | Efecto según la luz |
|---|---|---|
| Hoja del alba | Arma | De día, +2 de fuerza; de noche, −1 |
| Daga de sombra | Arma | De noche, +2 de fuerza; de día, −1 |
| Arco del ocaso | Arma | En el crepúsculo, +1 de alcance |
| Fuego solar | Hechizo | De día cuesta la mitad de PM; de noche, el doble |
| Luz de luna | Hechizo de curación | De noche cura un 50 % más; de día cuesta el doble de PM |
| Velo del crepúsculo | Apoyo | En el crepúsculo, sus modificadores valen el doble |

Regla general de la noche, para los dos bandos: **de noche se ve peor**; las armas con alcance máximo de 3 o más casillas pierden 1 de alcance en las batallas que empiezan de noche.

Cada enseñanza de luz parte de un arma, hechizo o apoyo del catálogo; las bases de partida están en el encargo del carril N y se calibran en la ronda 3. La fuerza de un arma nunca baja de 0. La regla de alcance afecta solo a las armas, no a los hechizos. Las enseñanzas de luz y la regla de alcance llegan en la ronda 3, con el catálogo derivado. Las afinidades de luz (§7.3) llegan en la ronda 1.

### 7.5 El plazo

> Retirado por DEC-137: el plazo y su recargo. Se conserva como historial.

La senda tiene un **plazo**: la medianoche que cierra el tercer día. Es lo que impide descansar sin límite. El plazo es un número de los datos: la calibración de la ronda 2, con 3 minutos por UT, lo ha llevado al mediodía del día 4 ([[DEC-063]]); los ejemplos de este documento usan la medianoche del día 3.

- Recorrer un acto por día y acampar cada noche lleva a vencer al jefe final hacia las 20:00 del día 3: quedan unas cuatro horas de margen. Cada alto, cada rodeo y cada batalla lenta se comen ese margen; cada marcha nocturna lo recupera a cambio de riesgo.
- **Pasado el plazo**, la senda no termina: cada batalla rival cuesta un 10 % más de presupuesto por cada hora de retraso empezada, hasta un máximo del 50 % (**recargo del plazo**).
- Cada hora entera de margen al vencer al jefe final da puntos (§10.1).
- En la ronda 1, que solo tiene un acto, el plazo es el alba del día 2 (06:00), para que se pueda probar una noche entera.

### 7.6 La vigilia

> Retirado por DEC-137: la vigilia. Se conserva como historial.

Una compañía no puede marchar y combatir sin dormir. Si lleva **más de 24 horas sin acampar** (un alto no cuenta), está en **vigilia**: todas sus unidades sufren Agotamiento (−1 de iniciativa) hasta que acampe. La cabecera muestra las horas que lleva despierta.

De aquí sale el ritmo natural del modo: marchar y combatir con una luz, acampar con la otra, y pagar provisiones cada vez que se duerme.

### 7.7 Los peligros de la noche

- **Marchar de noche**: cada marcha que empieza de noche tiene un 20 % de probabilidad de mal encuentro (§8.5).
- **Acampar al raso**: acampar fuera de una parada de campamento tiene un 25 % de probabilidad de mal encuentro.
- El porcentaje se ve siempre antes de decidir. Como máximo ocurren 2 malos encuentros no elegidos por acto.

### 7.8 Día perfecto y senda perfecta

- Para el día perfecto, el día se cuenta **de alba a alba** (06:00 a 06:00): las batallas de la madrugada cuentan para el día anterior. La cabecera y el plazo usan el día de calendario.
- **Día perfecto**: un día en el que la compañía gana al menos 2 batallas y no sufre ninguna caída. Da puntos y, al amanecer siguiente, 5 provisiones. El día en curso al vencer al jefe final se cierra con lo que lleve.
- **Senda perfecta**: vencer al jefe final antes del plazo, sin muertes ni cicatrices y con todos los días de la senda perfectos. Es el logro mayor del modo.

### 7.9 Por qué funciona

| Tentación del jugador | Lo que cuesta |
|---|---|
| Dejar un enemigo vivo y curarse con el sanador antes de rematarlo | Cada cura son 8 minutos; puede cambiar la luz de la siguiente batalla y acerca el plazo |
| Esperar a que el rival venga | Cada «Esperar» son 5 minutos |
| Fallar «¡A por ellos!» | 22 minutos |
| Descansar siempre que se pueda | Provisiones cada vez, y horas del plazo |
| No descansar nunca | Vigilia, heridas que se arrastran y batallas de noche con una compañía diurna |
| Marchar de noche para ganar tiempo | Riesgo de mal encuentro y rivales nocturnos |

El jugador ya sabe leer UT desde la primera partida. La Senda solo le dice que también cuentan cuando acaba la batalla, y que la hora a la que llega importa.

## 8. Economía

### 8.1 Provisiones

La senda tiene **un solo recurso: las provisiones**. Con ellas se paga el mercado y se paga cada descanso. No hay una segunda moneda: comer o comprar es la decisión.

| Ingreso | Provisiones |
|---|---|
| Batalla ganada | 14 |
| Élite ganada | 22 |
| Jefe vencido | 32 |
| Rapidez: por cada 10 UT enteras por debajo de 60 (50 UT da +1; 52 UT, nada) | +1 (máximo +4) |
| Día perfecto | +5 al amanecer siguiente |

| Gasto en el mercado | Precio |
|---|---|
| Reclutar una unidad (3 ofertas por mercado, sorteadas; rango 1 en el primer acto, rango 1 o 2 después) | Su coste en puntos (coste base × multiplicador de rango) |
| Reliquia | 25–40 |
| Enseñanza de arma / hechizo / apoyo | 15 / 20 / 30 (las de luz, 5 más) |
| Curar del todo a una unidad | 8 |
| Quitar una aflicción | 8 |
| Quitar una maldición | 20 |
| Quitar una cicatriz | 25 |

| Gasto en descansos (§8.3) | Precio |
|---|---|
| Hacer un alto | 1 provisión por unidad de la compañía |
| Acampar | 2 provisiones por unidad de la compañía |
| Entrenar en un campamento | 4 |

El precio de reclutar es el coste en puntos que ya calibra el point-buy ([[DEC-038]]): si mañana se rebalancea una unidad, su precio en La Senda se ajusta solo. Una compañía grande come más: la sexta unidad se paga también en cada descanso.

Un jugador medio ingresa entre 180 y 230 provisiones por senda y gasta entre un 10 y un 20 % en descansar: el resto da para 2 reclutas, 2 reliquias y 2 enseñanzas, no para todo.

### 8.2 Botín tras la batalla

Se ofrece 1 entre 3 opciones sorteadas con la semilla:

| Opción | Efecto |
|---|---|
| Galón | +1 galón a la unidad que elijas |
| Vendas | Toda la compañía recupera un 40 % de sus PV |
| Provisiones | +10 provisiones |
| Enseñanza | Un arma, hechizo o apoyo concreto para la unidad que elijas (poco frecuente) |

### 8.3 Descansos y campamento

Se puede descansar **en el mapa, antes de emprender una marcha**, y en las paradas de campamento. Como máximo un descanso entre parada y parada.

| Descanso | Reloj | Efecto | Coste |
|---|---|---|---|
| Hacer un alto | +2 horas | Toda la compañía recupera el 20 % de sus PV | 1 provisión por unidad |
| Acampar hasta el alba | Hasta las 06:00 siguientes | Toda la compañía recupera el 50 % de sus PV y termina la vigilia | 2 provisiones por unidad |
| Acampar hasta el ocaso | Hasta las 18:00 siguientes | Igual que el anterior; es el descanso de las compañías nocturnas | 2 provisiones por unidad |

- Acampar menos de 6 horas cuenta como un alto a todos los efectos: cuesta 1 provisión por unidad, cura el 20 %, no termina la vigilia y no tiene riesgo.
- **Sin provisiones suficientes** para el precio completo se puede descansar igual: no se cobra nada, el reloj avanza y la vigilia termina si se acampa, pero nadie se cura.
- **Al raso** (en el mapa), acampar tiene un 25 % de probabilidad de mal encuentro (§7.7). Hacer un alto no tiene riesgo.
- El descanso del mapa se hace antes de emprender la marcha, no al llegar ante la parada. Descansar en una parada de campamento no impide otro descanso en el mapa antes de la marcha siguiente.
- **En una parada de campamento**, los descansos cuestan la mitad (redondeando hacia arriba), no hay riesgo, y acampar quita una aflicción a cada unidad. Además se puede **entrenar**: 2 horas y 4 provisiones para que una unidad gane 2 galones. En un campamento se elige una sola cosa: un descanso, entrenar o seguir de largo.

### 8.4 Encrucijadas

Encuentros en datos: un texto corto y 2 o 3 opciones cuyos efectos salen de un vocabulario cerrado (provisiones, reloj, curar, herir, galón, cicatriz, aflicción, reliquia, pacto, maldición, quitar maldición, reclutar, modificador de la siguiente batalla). Cuando una opción tiene un resultado al azar, su probabilidad se ve antes de elegir. Si ninguna opción de un encuentro está disponible, se ofrece «Seguir» sin efecto. Doce para la primera versión:

| Encuentro | Opciones |
|---|---|
| El puente roto | Dar un rodeo (+90 min) · Vadear (una unidad al azar pierde el 30 % de sus PV) |
| El desertor | Acogerlo (se une un soldado con una cicatriz) · Dejarlo ir (+5 provisiones) |
| La curandera del camino | Pagar 10 (quita una cicatriz) · Aceptar su infusión (cura un 30 % a todos y quita una aflicción a una unidad al azar que tenga alguna) |
| El atajo del desfiladero | Tomarlo (la siguiente marcha dura la mitad, la siguiente batalla es una emboscada) · Seguir el camino |
| La hoguera ajena | Compartirla (cura un 20 %, +30 min) · Saquearla (+12 provisiones, la siguiente batalla lleva refuerzos) |
| El mercader perdido | Escoltarlo (+60 min, una reliquia al azar) · Indicarle el camino (+6 provisiones) |
| Entrenamiento al alba | Una unidad gana 2 galones y empieza la siguiente batalla con un 20 % menos de PV · Dejarlas dormir |
| La ofrenda del túmulo | Ofrecer 15 provisiones (una enseñanza de apoyo) · Pasar de largo |
| El veterano sin compañía | Contratarlo por 20 (se une una unidad de rango 2) · Escuchar sus historias (+1 galón a una unidad) |
| Tormenta | Refugiarse (+60 min) · Seguir (la siguiente batalla tiene barro) |
| La ermita | Rezar (+120 min, quita una maldición) · Dejar una limosna de 5 (quita una aflicción a una unidad) |
| El cofre sellado | Abrirlo (una reliquia al azar; 30 % de que sea una maldición) · Venderlo cerrado (+8 provisiones) |

Los pactos (§6.6) se ofrecen como tercera opción del botín de reliquias de las élites y los jefes: dos reliquias y un pacto.

### 8.5 Malos encuentros

Un mal encuentro es un encuentro que el jugador **no ha elegido**: le sale por marchar de noche o por acampar al raso (§7.7). Siempre deja escoger entre dos males.

| Mal encuentro | Cuándo | Opciones |
|---|---|---|
| Ladrones en la noche | Marcha o acampada | Pagarles (−10 provisiones) · Perseguirlos (la siguiente batalla es una emboscada) |
| Fiebres del pantano | Marcha o acampada | Aguantar (una unidad al azar recibe Fiebre) · Comprar remedios (−6 provisiones) |
| Lobos | Marcha | Plantarles cara (una unidad al azar pierde el 25 % de sus PV) · Dar un rodeo (+90 min) |
| Niebla cerrada | Marcha | Esperar a que levante (+120 min) · Seguir a ciegas (una unidad al azar recibe Torcedura) |
| El ídolo del camino | Marcha | Llevárselo (una maldición al azar y +15 provisiones) · Dejarlo (una unidad al azar recibe Desánimo) |
| Raciones echadas a perder | Acampada | Tirarlas (−8 provisiones) · Comérselas (una unidad al azar recibe Fiebre) |
| Pesadillas | Acampada | Velar a la unidad (este descanso no cura a nadie) · Dejarla dormir (recibe Miedo a la oscuridad) |

Límites para que la mala suerte no decida la senda:

- Como máximo 2 malos encuentros no elegidos por acto.
- Ningún mal encuentro mata, deja cicatriz ni baja un atributo de 1; «herir» nunca deja a una unidad por debajo de 1 PV.
- Toda penalización se puede quitar pagando (aflicción 8, maldición 20) y las aflicciones se pasan solas.
- El jugador que no quiere riesgo puede no correrlo: marchar de día y acampar en paradas de campamento. Lo paga en horas del plazo.

## 9. Dinámicas que se buscan

| Dinámica | De qué reglas sale | Qué siente el jugador |
|---|---|---|
| **Ritmo contra seguridad** | Reloj de la senda + plazo + heridas que se arrastran | «Puedo curarme, pero se me va la tarde» |
| **Elegir la luz** | Afinidades + duración de las marchas + descansos | «Si doy el rodeo llego de noche, y de noche mi asesino manda» |
| **Dormir o seguir** | Vigilia + descansos de pago + peligros de la noche | «Acampar son 8 provisiones; seguir es ir agotados» |
| **Tentación con letra pequeña** | Pactos, cofres y marchas nocturnas con el riesgo a la vista | «Un 30 % de maldición por una reliquia… venga» |
| **Veteranos contra reserva** | Galones solo para quien despliega + cicatrices si cae malherida | «Mi mejor unidad está tocada: ¿la arriesgo o saco a la novata?» |
| **Formación contra dispersión** | Apoyos con aura enseñables + rivales que cazan sanadores | «Juntos pegan más, pero un mal turno los alcanza a todos» |
| **Ruta de riesgo** | Élites con reliquia frente a caminos tranquilos; campamento antes del jefe | «Esa reliquia me arregla la senda… si salgo entero» |
| **Anchura contra profundidad** | Provisiones escasas: reclutar o mejorar | «¿Sexta unidad o tercer apoyo?» |
| **Apego** | Nombre propio, historial, cicatrices y epitafio | «A Berta no la pierdo» |

Estrategias dominantes que el diseño vigila, y su freno:

| Estrategia degenerada | Freno |
|---|---|
| Curarse sin límite antes de rematar al último rival | Cada UT mueve el reloj: cambia la luz de la siguiente batalla y acerca el plazo |
| Descansar tras cada batalla | Cada descanso cuesta provisiones; un descanso por tramo; el plazo |
| Luchar siempre en la luz propia | Esperar a la luz cuesta horas y provisiones; el rival nocturno también mejora de noche |
| Cargar pactos y maldiciones sin pagar su precio | Contrapartidas en atributos y economía; máximo 2 maldiciones; puntos negativos al final |
| Un solo héroe que lo hace todo | Un héroe como máximo; la IA remata al más débil y caza sanadores; los galones de las demás se pierden |
| Compañía solo de arqueros | Máximo 2 unidades por clase de unidad al reclutar; élites que cierran distancias |
| Evitar todos los combates | Reglas del generador: toda ruta tiene al menos 2 batallas por acto, y sin batallas no hay galones ni provisiones |
| Repetir una batalla que iba mal recargando la página | La batalla en curso se guarda y se retoma en el mismo punto ([[ESP-009]] §4.5) |

## 10. Final de la senda, puntuación y crónica

### 10.1 Puntuación

| Concepto | Puntos |
|---|---|
| Batalla ganada | 100 |
| Élite ganada | 200 |
| Jefe vencido | 300 |
| Día perfecto | 250 |
| Hora entera de margen antes del plazo al vencer al jefe final | 15 (máximo 24 horas) |
| Unidad viva al final, sea cual sea el resultado | 150 |
| Cicatriz | −50 |
| Maldición sin quitar al final | −75 |
| Unidad muerta | −200 |

**Senda perfecta**: vencer al jefe final antes del plazo, sin muertes, sin cicatrices y con todos los días perfectos (§7.8). Es el logro mayor del modo.

Al terminar se muestra la crónica de la senda y un texto para compartir, como en el reto diario:

```text
PerfectDay · La Senda · semilla 482913
La Estratega vencida el día 3 a las 19:40 · 9 batallas · 0 muertes
2 días perfectos · 5 240 puntos
```

### 10.2 Crónica y desbloqueos

Lo que se conserva entre sendas es **variedad, no fuerza**: una compañía nueva nunca empieza más fuerte por haber jugado más.

| Hito | Desbloquea |
|---|---|
| Terminar el primer acto | Compañía «Los Errantes» (3 unidades al azar) |
| Vencer al jefe final | Compañía «La Vieja Guardia» (2 unidades de rango 2) y la ascensión 1 |
| Vencer al jefe final sin luchar ninguna batalla de día | Compañía «Los Noctámbulos» (Asesino, Mago, Druida) |
| Vencer con cada compañía | Su estandarte en la crónica (solo decorativo) |
| Cada ascensión superada | La ascensión siguiente (hasta 5) |

**Ascensiones** (dificultad opcional acumulativa): 1) el plazo se adelanta 6 horas; 2) élites un 15 % más caras; 3) las caídas vuelven con el 10 % de los PV; 4) el mercado y los descansos son un 25 % más caros; 5) el jefe final cuesta un 20 % más.

**Senda del día**: una senda con la semilla de la fecha, igual para todos, junto al reto diario. En la primera versión guarda la mejor puntuación local; la clasificación en servidor llega con O3-4.

## 11. Experiencia de usuario

### 11.1 Pantallas

| Pantalla | Contenido |
|---|---|
| Inicio de La Senda | Continuar senda guardada, senda nueva (semilla opcional), senda del día, crónica |
| Elección de compañía | Las tres compañías con sus unidades, estilo y provisiones |
| Mapa de la senda | El acto con sus paradas, caminos y duración de cada marcha; día, hora, franja y plazo; hora y luz de llegada a cada parada; provisiones; compañía resumida; botón de descansar |
| Antes de la batalla | Rival (nombre, perfil, ejército), mapa, modificador, luz de la batalla y su efecto en cada unidad, a quién despliegas y dónde |
| Batalla | La pantalla de partida de siempre, con el día, la hora y la luz en la cabecera; el tablero se tiñe según la luz |
| Tras la batalla | Informe de batalla, caídas y cicatrices, galones, tiempo gastado, aflicciones que se pasan |
| Botín y ascensos | Elegir 1 de 3; elegir atributos al subir de rango |
| Campamento, mercado, encrucijada, mal encuentro | Una pantalla por tipo, con el coste de cada opción a la vista |
| Descansar (en el mapa) | Los tres descansos con su coste, la hora a la que terminan y el riesgo al raso |
| Fin de la senda | Crónica, puntuación, desbloqueos, compartir, «otra senda» |

### 11.2 Decisiones del jugador fuera de la batalla

La presentación incluye una maqueta de cada pantalla (sección «Tus decisiones»).

| Cuándo | Qué decide | Qué pone en juego |
|---|---|---|
| En el mapa de la senda | Por qué camino sigue | Riesgo (élite, con reliquia) contra seguridad (campamento, mercado), y la **hora y la luz** con las que llegará |
| En el mapa, antes de marchar | Si descansa: un alto, acampar hasta el alba o hasta el ocaso | Provisiones, horas del plazo y, al raso, riesgo de mal encuentro |
| En el mapa, de noche | Si marcha de noche o espera | Tiempo ganado contra un 20 % de mal encuentro y rivales nocturnos |
| Antes de cada batalla | Qué unidades despliega y dónde | Galones para las que entran; cicatriz si una entra malherida y cae; quién está en su luz y quién no |
| Tras cada batalla | Un botín entre tres | Curar ahora, mejorar una unidad o ahorrar provisiones |
| Tras una élite o un jefe | Una reliquia entre dos, o un pacto | Una ventaja limpia contra una mayor con contrapartida |
| Cuando una unidad asciende | Qué atributo sube, punto a punto | La especialización de esa unidad para el resto de la senda |
| En un campamento | Descansar barato y seguro, entrenar o seguir de largo | Provisiones y horas |
| En un mercado | Reclutar, comprar reliquias o enseñanzas, curar, quitar aflicciones, maldiciones o cicatrices | Provisiones, que no alcanzan para todo |
| En una encrucijada | Una opción entre dos o tres | Reloj, provisiones, PV, una penalización o una ventaja para la siguiente batalla |
| En un mal encuentro | El mal menor entre dos | Provisiones, horas, una aflicción o una maldición |
| En cualquier momento | Seguir o abandonar la senda | La puntuación conseguida hasta ahí |

### 11.3 Principios

- **El coste siempre a la vista**: toda opción muestra lo que cuesta en horas, provisiones o riesgo (con su porcentaje) antes de elegirla.
- **La luz se ve**: la cabecera muestra un sol o una luna sobre un arco de 24 horas; el fondo del mapa y el tinte del tablero cambian con la franja. Es solo presentación: la regla es la afinidad.
- **Nada irreversible sin aviso**: desplegar una unidad malherida muestra «si cae, se llevará una cicatriz».
- **Las ayudas de las Olas 1 y 2 siguen activas**: zona de peligro, pronóstico de combate, línea de tiempo predictiva y movimiento en borrador.
- **Guardado automático** tras cada decisión; la senda se puede cerrar y continuar otro día.
- **Entrada recomendada**: el menú sugiere el tutorial jugable a quien no lo ha completado.

## 12. Fuera de la primera versión

| Idea | Cuándo |
|---|---|
| Unidades del catálogo compartido como mercenarios y rivales | Tras la primera versión; necesita sesión iniciada |
| Clasificación de la senda del día validada en el servidor | Con O3-4 |
| Misiones con objetivos (capturar, escoltar, aguantar) como tipos de batalla | Con O3-2 |
| Mapas generados con la semilla | Con O3-3 |
| Reliquias que cambian reglas dentro de la batalla | Cuando el núcleo tenga puntos de extensión para ello |
| Luz que cambia en mitad de una batalla | Cuando el núcleo tenga puntos de extensión para ello |
| Unidades nuevas con forma de día y forma de noche | Cuando entren en el catálogo; la tabla de afinidad por unidad ya las admite |
| Segunda moneda (por ejemplo, cristales para las reliquias) | Solo si la calibración demuestra que un recurso no basta |
| Retirada de una batalla perdida | Se valorará tras probar la dificultad |

## 13. Requisito e historias de usuario propuestos

Los da de alta la sesión principal en `okf/requisitos` y `okf/hu` en la fase 0 del plan ([[ESP-009]] §5), antes de la ronda 1.

```text
ID:           REQ-075
Título:       La Senda (modo roguelite)
Descripción:  El juego ofrece un modo de un jugador en el que una compañía persistente
              recorre una senda de paradas generada con una semilla, encadenando batallas
              contra la IA durante varios días y noches, con heridas, galones, botín, reloj de
              la senda, luz, provisiones, penalizaciones y derrota definitiva.
Criterios:    - Misma semilla, misma compañía y mismas decisiones producen la misma senda.
              - Las unidades conservan atributos, heridas, galones, cicatrices y aflicciones entre batallas.
              - El reloj de la senda recorre varios días; la luz de cada batalla ajusta atributos por afinidad.
              - Las provisiones son el único recurso: pagan el mercado y los descansos.
              - La derrota en una batalla termina la senda.
              - La senda se guarda sola y se puede continuar tras cerrar el navegador.
              - Todo el contenido (compañías, reliquias, afinidades, penalizaciones, encuentros, rivales, números) está en datos.
Dependencias: REQ-040, REQ-041
```

```text
ID:           HU-041
Título:       Empezar una senda
Actor:        Jugador
Acción:       elige una compañía y comienza una senda nueva, con semilla propia o sorteada
Beneficio:    jugar una partida larga distinta cada vez y poder repetir una concreta
Descripción:  Desde el inicio el jugador entra en La Senda, ve las compañías disponibles
              con sus unidades y provisiones, elige una y aparece el mapa del primer acto.
Escenario:    Ana pulsa «La Senda», elige «La Guardia» y ve el mapa del primer acto.
Happy Path:   Se crea la senda con su semilla, se guarda y se muestra el mapa en el día 1 a las 06:00.
Errores:      Una semilla no válida se rechaza con aviso y se propone una sorteada; si hay
              una senda guardada se pide confirmar antes de sustituirla.
Criterios:    - La semilla se muestra y se puede copiar.
              - Dos sendas con la misma semilla y compañía generan el mismo mapa.
              - Empezar una senda nueva con otra guardada pide confirmación.
Dependencias: Mandatory: HU-031
              Weak: HU-027
```

```text
ID:           HU-042
Título:       Recorrer el mapa de la senda
Actor:        Jugador
Acción:       elige la siguiente parada entre las conectadas con la actual
Beneficio:    planificar la ruta según el estado de su compañía, la hora y la luz de llegada
Descripción:  El mapa del acto muestra todas las paradas, su tipo y los caminos. Solo se
              pueden elegir las paradas conectadas con la última visitada.
Escenario:    Ana ve que el camino de arriba pasa por una élite y el de abajo por un mercado.
Happy Path:   Al elegir una parada válida se abre su pantalla (batalla, campamento, mercado
              o encrucijada) y la parada queda marcada como visitada.
Errores:      Una parada no conectada no se puede elegir y explica por qué.
Criterios:    - Se ven el tipo de cada parada, los caminos de todo el acto y la duración de cada marcha.
              - Cada parada conectada muestra la hora y la luz con las que se llegaría.
              - Solo son elegibles las paradas conectadas.
              - El mapa cumple las reglas del generador (§5.2 de ESP-008).
Dependencias: Mandatory: HU-041
              Weak: —
```

```text
ID:           HU-043
Título:       Combatir con la compañía
Actor:        Jugador
Acción:       despliega hasta 5 unidades de su compañía y libra la batalla de la parada
Beneficio:    que cada batalla cuente para la siguiente
Descripción:  La batalla usa el núcleo de reglas sin cambios. Las unidades entran con sus
              atributos, heridas y ajustes de luz; al ganar se aplican caídas, cicatrices,
              galones, tiempo gastado y provisiones; al perder termina la senda.
Escenario:    Ana despliega 3 unidades, gana en 52 UT y pierde a su lancero, que estaba sano.
Happy Path:   El lancero vuelve con el 25 % de sus PV y sin cicatriz, las desplegadas ganan
              galones, la hora avanza 52 minutos y se ofrece el botín.
Errores:      Si la compañía pierde, se muestra el fin de la senda con su crónica. Si se
              cierra el navegador a mitad de batalla, al volver se retoma en el mismo punto.
Criterios:    - Los PV iniciales de cada unidad son los que tenía al acabar la batalla anterior.
              - Una unidad que cae habiendo empezado malherida recibe una cicatriz.
              - Una unidad con 2 cicatrices que recibe otra muere.
              - El reloj de la senda avanza exactamente el reloj de partida final.
Dependencias: Mandatory: HU-042, HU-031
              Weak: HU-028
```

```text
ID:           HU-044
Título:       Hacer crecer la compañía
Actor:        Jugador
Acción:       elige botín, asciende unidades, recluta, compra reliquias y enseñanzas, y acepta o rechaza pactos
Beneficio:    construir una compañía propia a lo largo de la senda
Descripción:  Tras cada batalla se elige 1 de 3 botines. Al alcanzar los galones de un
              rango, el jugador reparte los puntos eligiendo entre 2 atributos por punto.
              En el mercado gasta provisiones en reclutas, reliquias, enseñanzas y curas.
Escenario:    Ana asciende a su soldado a rango 2 y le enseña el apoyo «Muro de escudos».
Happy Path:   Los cambios se aplican a la unidad y se ven en su ficha y en la batalla siguiente.
Errores:      No se puede comprar sin provisiones suficientes, reclutar con la compañía
              llena ni enseñar una quinta acción; cada caso explica el motivo.
Criterios:    - Cada punto de ascenso ofrece 2 atributos distintos según la clase de unidad.
              - Una enseñanza se usa en la batalla siguiente.
              - El precio de reclutar es el coste en puntos de la unidad.
Dependencias: Mandatory: HU-043
              Weak: HU-018
```

```text
ID:           HU-045
Título:       Administrar el reloj de la senda
Actor:        Jugador
Acción:       consulta el día y la hora y decide cuándo marchar, cuándo descansar y a qué
              hora llegar a cada batalla
Beneficio:    que el tiempo sea un recurso también entre batallas y que la senda dure
              varios días con sus noches
Descripción:  La cabecera muestra el día, la hora, la franja y las horas que quedan hasta
              el plazo. Marchar, combatir y descansar mueven el reloj. Descansar cuesta
              provisiones. Pasado el plazo los rivales cuestan más; más de 24 horas sin
              acampar ponen a la compañía en vigilia.
Escenario:    Son las 19:10 del día 1 y la siguiente parada de Ana es una élite a 120 minutos:
              con su compañía diurna de 3 unidades decide acampar hasta el alba, antes de
              marchar, pagando 6 provisiones.
Happy Path:   Cada opción muestra antes de elegirla su coste en provisiones, la hora de
              llegada y la luz resultante; al elegirla el reloj se actualiza.
Errores:      Sin provisiones el descanso se permite avisando de que no cura. Pasado el
              plazo, la pantalla previa a la batalla avisa del recargo rival.
Criterios:    - La senda empieza el día 1 a las 06:00 y el plazo es la medianoche que cierra el día 3.
              - El reloj avanza la duración de cada marcha, las UT finales de cada batalla y cada descanso.
              - Un alto cuesta 1 provisión por unidad y acampar 2; en una parada de campamento, la mitad.
              - Pasado el plazo el presupuesto rival sube un 10 % por hora empezada, hasta el 50 %.
              - Con más de 24 horas sin acampar, todas las unidades sufren Agotamiento hasta acampar.
Dependencias: Mandatory: HU-043
              Weak: HU-034
```

```text
ID:           HU-046
Título:       Terminar, puntuar y continuar una senda
Actor:        Jugador
Acción:       termina una senda, ve su crónica y puntuación, y puede retomarla si la dejó a medias
Beneficio:    cerrar cada partida con un resultado que compartir y motivos para otra
Descripción:  Al ganar o perder se muestra la crónica con la puntuación, los desbloqueos y
              un texto para compartir. Una senda sin terminar se guarda sola y se continúa
              desde el inicio de La Senda.
Escenario:    Ana cierra el navegador en el mercado del segundo acto y vuelve al día siguiente.
Happy Path:   «Continuar» la devuelve al mercado con la misma compañía, día, hora y provisiones.
Errores:      Una senda guardada con un formato antiguo o dañado no se carga: se avisa y se
              ofrece empezar otra, sin romper la pantalla.
Criterios:    - La puntuación sigue la tabla de §10.1 de ESP-008.
              - Un día perfecto exige 2 batallas ganadas y ninguna caída entre un alba y la siguiente.
              - La senda perfecta exige victoria final antes del plazo, cero muertes, cero cicatrices y todos los días perfectos.
              - Los desbloqueos no dan ventaja de fuerza a la siguiente senda.
Dependencias: Mandatory: HU-043
              Weak: HU-022
```

```text
ID:           HU-047
Título:       Jugar con la luz
Actor:        Jugador
Acción:       elige con qué luz libra cada batalla sabiendo cómo afecta a sus unidades y al rival
Beneficio:    que el ciclo de día y noche cambie la táctica y la construcción de la compañía
Descripción:  Cada batalla se libra con la luz del minuto en que empieza: día, crepúsculo o
              noche. Cada unidad tiene una afinidad de luz que sube o baja un
              atributo. Hay enseñanzas y reliquias cuyo efecto depende de la luz.
Escenario:    Ana ve en el mapa que por el camino corto llega a la batalla a las 19:40
              (crepúsculo) y por el largo a las 20:10 (noche), con su asesino en su luz.
Happy Path:   El mapa muestra la hora y la luz de llegada a cada parada conectada; la
              pantalla previa a la batalla lista el efecto de la luz en cada unidad propia
              y rival, y la batalla aplica exactamente esos ajustes.
Errores:      Si una unidad queda penalizada por la luz, la pantalla previa lo avisa antes
              de desplegarla; ningún ajuste deja un atributo por debajo de 1.
Criterios:    - La luz de la batalla es la de su minuto de inicio y no cambia durante la batalla.
              - Las afinidades se aplican igual a la compañía y al rival.
              - Las batallas que empiezan de noche sortean a los rivales con peso doble para unidades nocturnas.
              - Una enseñanza de luz usa en cada batalla los números de la luz de esa batalla.
Dependencias: Mandatory: HU-045
              Weak: HU-044
```

```text
ID:           HU-048
Título:       Afrontar penalizaciones
Actor:        Jugador
Acción:       recibe aflicciones, maldiciones y malos encuentros, y decide cómo evitarlos,
              sobrellevarlos o quitarlos
Beneficio:    que el riesgo tenga consecuencias que se puedan gestionar y no decida la senda
              por pura mala suerte
Descripción:  Marchar de noche y acampar al raso pueden provocar un mal encuentro, que deja
              elegir entre dos males. Una aflicción penaliza a una unidad durante unas
              batallas; una maldición penaliza a toda la compañía hasta que se quita.
Escenario:    Ana marcha de noche, le sale «Fiebres del pantano» y prefiere pagar 6
              provisiones antes que dejar con fiebre a una unidad.
Happy Path:   El riesgo se muestra en porcentaje antes de marchar o acampar; el mal encuentro
              ofrece dos opciones con su efecto; la penalización aparece en la ficha de la
              unidad o en la lista de reliquias, con lo que le queda y cómo quitarla.
Errores:      Si una opción no se puede pagar aparece desactivada con su motivo y siempre
              queda al menos una opción elegible.
Criterios:    - Marchar de noche tiene un 20 % de mal encuentro y acampar al raso un 25 %.
              - No hay más de 2 malos encuentros no elegidos por acto.
              - Una aflicción se pasa tras las batallas ganadas que indica y se puede quitar por 8 provisiones.
              - Una maldición dura hasta quitarla: 20 provisiones, vencer a un jefe o «La ermita».
              - Ninguna penalización mata, deja cicatriz ni baja un atributo de 1.
Dependencias: Mandatory: HU-045
              Weak: HU-044
```

## 14. Números de partida y cómo se calibran

Todos los números de este documento son valores iniciales que viven en datos. Antes de darlos por buenos, el simulador juega miles de sendas con jugadores automáticos ([[ESP-009]] §6). Objetivos de calibración:

| Indicador | Objetivo |
|---|---|
| Sendas ganadas por el jugador automático «cauto» | 25–40 % |
| Sendas ganadas por el jugador automático «aleatorio» | Menos del 5 % |
| Parada mediana en la que pierde el «cauto» | En el segundo acto |
| Sendas ganadas que terminan antes del plazo | 50–70 % |
| Días que dura una senda ganada | Entre 2,5 y 3,5 |
| Conversión de UT a minutos | Se elige entre 1, 2, 3 y 5 con el barrido del simulador y la prueba de Miki |
| Batallas que empiezan de noche o en el crepúsculo | 25–45 % |
| Ventaja de luchar en la luz propia frente a la contraria (misma compañía y rival) | Entre 8 y 15 puntos de victorias |
| Días perfectos por senda ganada | Entre 0,8 y 1,5 |
| Provisiones gastadas en descansos | 10–20 % del ingreso |
| Malos encuentros por senda | Entre 1 y 3 |
| Ganadas con cada compañía inicial | Diferencia máxima de 10 puntos entre compañías |
| Muertes definitivas por senda ganada | Entre 0,5 y 1,5 |
| Opción de botín más elegida por el jugador «codicioso» | Ninguna por encima del 45 % ni por debajo del 8 % |
| Duración de una senda completa jugada por una persona | 50–70 minutos |
