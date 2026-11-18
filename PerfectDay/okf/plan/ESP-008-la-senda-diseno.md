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
  related: [ESP-009, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-005, DEC-038, DEC-048, DEC-053]
---

# ESP-008 — La Senda: diseño del modo roguelite

> Propuesta de diseño de la mejora O3-1 del roadmap ([[ESP-007]]). Versión visual: [ESP-008-la-senda-diseno.html](ESP-008-la-senda-diseno.html). El plan de implementación y los encargos para los agentes están en [[ESP-009]]. Estado: **borrador pendiente de la revisión de Miki**; nada de esto está implementado.

## 1. La idea en una frase

**Un día, una compañía, un camino.** Diriges una compañía pequeña desde el alba hasta el ocaso por una senda de batallas encadenadas; entre combate y combate reclutas, entrenas y decides por dónde seguir. Si pierdes una batalla, la senda termina. El «día perfecto» que da nombre al juego es llegar al final antes de que se ponga el sol sin haber perdido a nadie.

Una senda completa dura entre 45 y 60 minutos: 15 paradas, de las que 9 o 10 son batallas de 3 a 5 minutos.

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
| Partidas cortas y completas, con final | Tres actos y un jefe final en menos de una hora |
| Cada partida es distinta | Mapa de la senda, rivales, botín y encuentros salen de la semilla |
| Decisiones con consecuencias que se arrastran | Las heridas, las cicatrices y la luz del día pasan de una batalla a la siguiente |
| Construir una combinación propia | Enseñanzas (armas, hechizos y apoyos) y reliquias |
| Perder duele, pero enseña | La derrota termina la senda; la crónica guarda lo conseguido y desbloquea variedad |
| «Una más» | Semilla compartible, senda del día y ascensiones |

### 2.3 Lo que solo PerfectDay puede hacer

1. **El tiempo ya es la moneda del combate** (la pila de activación y las UT). La Senda lo convierte también en la moneda del viaje: la **luz del día**.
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
- **Una batalla dura alrededor de una hora de reloj** si 1 UT es 1 minuto. Diez batallas son unos 600 minutos y un día de sol a sol son 720. Esa coincidencia es la base de la luz del día (§7).

## 3. Pilares de diseño

| Pilar | Qué significa | Qué descarta |
|---|---|---|
| **P1. El tiempo es la moneda, también fuera del combate** | Cada UT gastada en batalla y cada descanso consumen luz del día | Curar gratis esperando; batallas eternas sin coste |
| **P2. La compañía tiene historia** | Unidades con nombre propio, galones, cicatrices y epitafio | Unidades intercambiables; muerte instantánea sin aviso |
| **P3. Se construye con piezas que ya conoces** | Armas, hechizos y apoyos del catálogo; nada de reglas nuevas en el núcleo | Cartas, maná u otros sistemas ajenos al juego |
| **P4. Cabe en una sentada y se puede repetir** | 45–60 minutos, guardado automático, semilla compartible | Campañas de varias horas; progreso que se compra jugando más |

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
  C -->|Campamento| H[Descansar o entrenar]
  C -->|Mercado| I[Reclutar, comprar, curar]
  C -->|Encrucijada| J[Encuentro con decisión]
  G --> B
  H --> B
  I --> B
  J --> B
  G -->|Jefe del tercer acto vencido| Z
```

Tres bucles encajados:

| Bucle | Duración | Decisión central |
|---|---|---|
| **Activación** (ya existe) | Segundos | ¿Muevo, golpeo, espero o cargo? Cada opción cuesta UT |
| **Batalla** (ya existe) | 3–5 minutos | ¿A quién expongo y a quién remato primero? |
| **Senda** (nuevo) | 45–60 minutos | ¿Por dónde voy, a quién despliego, en qué gasto y cuánto día me queda? |

## 5. Estructura de la senda

### 5.1 Actos y paradas

- Tres **actos**: Alba, Mediodía y Ocaso.
- Cada acto tiene 4 **etapas** con 2 o 3 paradas cada una y termina en un **jefe**. El jugador pisa una parada por etapa: 5 paradas por acto, 15 por senda.
- Desde cada parada se puede avanzar a 1 o 2 paradas de la etapa siguiente (las contiguas). El mapa completo del acto se ve desde el principio: planificar la ruta es parte del juego.

### 5.2 Tipos de parada

| Parada | Qué pasa | Recompensa | Peso al generar |
|---|---|---|---|
| **Batalla** | Combate contra un ejército generado por presupuesto | Provisiones + botín a elegir entre 3 | 45 % |
| **Élite** | Combate contra un rival con nombre (perfil de IA y ejército temático), un 25 % más caro | Provisiones + una reliquia a elegir entre 3 | 12 % |
| **Encrucijada** | Encuentro breve con 2 o 3 opciones | Según la opción | 18 % |
| **Campamento** | Descansar (cura) o entrenar (galón); cuesta luz | — | 12 % |
| **Mercado** | Reclutar, comprar reliquias y enseñanzas, curar | — | 13 % |
| **Jefe** | Combate de fin de acto contra un rival con nombre | Provisiones + una reliquia a elegir entre 3 + toda la compañía recupera el 30 % de sus PV máximos | Fijo |

Reglas del generador (deterministas, con la semilla):

1. La primera etapa de cada acto es siempre de batallas.
2. La cuarta etapa de cada acto tiene al menos un campamento (descanso antes del jefe).
3. No hay élites en la primera etapa del acto Alba.
4. Ningún camino tiene dos paradas seguidas sin combate.
5. Todo camino de un acto pasa por al menos 2 batallas además del jefe.

### 5.3 Rivales

- **Presupuesto del rival** por parada global n (de 1 a 15): `20 + 6·(n − 1)` puntos (104 en el jefe final). Las élites multiplican por 1,25. El ejército rival se elige como en el reto diario: el más caro de 8 candidatos válidos para ese presupuesto ([[DEC-043]]).
- **Rango máximo rival**: 2 en Alba, 3 en Mediodía, 4 en Ocaso; el jefe final lleva un héroe de rango 5.
- **El presupuesto no depende de la fuerza del jugador**: jugar bien se nota. La dificultad sube con la senda, no con tu compañía.
- **Élites**: los cuatro perfiles de IA con carácter, cada uno con ejército temático.

| Élite | Perfil de IA | Ejército temático | Qué enseña a contrarrestar |
|---|---|---|---|
| La Furia | Agresiva | Goliath, asesinos y soldados, sin sanadores | Aguantar el primer choque |
| La Guardiana | Prudente | Lanceros en muro de escudos, curandero y druida | Romper formaciones y cortar la curación |
| La Cazadora | Cazadora | Arqueros y asesinos | Proteger a tus sanadores |
| La Hechicera | Hechicera | Magos con escolta de goliath | Cerrar distancias y gastarle los PM |

- **Jefes**: los de Alba y Mediodía son dos de las cuatro élites, elegidas por la semilla, con un rango más y un 25 % más de presupuesto que una élite normal. El jefe del Ocaso es siempre **La Estratega** (perfil equilibrado): un héroe de rango 5 con los tres apoyos del catálogo en su formación.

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

- Al empezar se elige **una de tres compañías** de 3 unidades de rango 1. Las compañías más caras en puntos empiezan con menos provisiones (60 menos su coste).

| Compañía | Unidades | Estilo | Coste | Provisiones iniciales |
|---|---|---|---|---|
| La Guardia | Soldado, Lancero, Curandero | Formación con apoyos; la más fácil | 31 | 29 |
| Los Cazadores | Arquero, Asesino, Druida | Distancia y estados alterados | 43 | 17 |
| El Círculo | Mago, Goliath, Soldado | Magia con un muro delante | 45 | 15 |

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

Con el catálogo actual ya salen combinaciones con carácter: un lancero con arco, un goliath que cura una vez por batalla, o tres auras distintas alrededor de un arquero. Cada arma, hechizo o apoyo nuevo que entre en el catálogo amplía La Senda sin tocar su código.

### 6.6 Reliquias

Mejoras pasivas para toda la senda. La primera versión limita sus efectos a tres familias que no necesitan reglas nuevas: atributos al desplegar, economía y curación entre batallas, y luz del día.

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
| Cuerno de guerra | Galones | La unidad más valiosa gana 2 galones extra en lugar de 1 |
| Farol | Luz | +90 minutos de luz al conseguirlo |
| Mapa del contrabandista | Luz | Descansar en un campamento cuesta la mitad de luz |

## 7. La luz del día

La mecánica que distingue a La Senda de cualquier otro roguelite táctico. No introduce ninguna unidad nueva: engancha dos relojes.

| Reloj | Dónde se ve | En qué se mide | Estado |
|---|---|---|---|
| Reloj de partida | Dentro de la batalla, como hoy | UT: mover 10, atacar 12, lanzar un hechizo 8, esperar 5. Una batalla termina con el reloj entre 40 y 90 UT | Ya existe; no cambia |
| Reloj del día | En la cabecera de todas las pantallas de la senda | Horas y minutos, de 06:00 a 18:00 | Nuevo |

**La única regla:** cuando termina una batalla, el día avanza tantos minutos como UT marcaba el reloj de partida. Ejemplo: la batalla termina con el reloj en 52 UT; eran las 09:10; pasan a ser las 10:02.

Qué implica para el jugador:

1. **Ganar rápido da margen.** Resolver una batalla en 40 UT en lugar de 90 ahorra 50 minutos, que después se pueden gastar en descansar (60 minutos) para curar a la compañía.
2. **Jugar lento tiene precio.** Dejar vivo al último rival para curarse antes de rematarlo sigue siendo posible, pero cada cura son 8 minutos del día.
3. **Si se hace de noche, todo es más duro.** Pasadas las 18:00 la senda no termina, pero los rivales llegan reforzados y se pierde el premio de llegar con luz.

Reglas completas:

- La senda dura un día: de las **06:00 a las 18:00**, 720 minutos de **luz** (240 por acto). En la ronda 1, que solo tiene un acto, la jornada dura 240 minutos para que la noche pueda llegar y se pueda probar.
- **1 UT de batalla = 1 minuto de luz.** Al terminar cada batalla se resta de la luz el reloj de partida final.
- Descansar en un campamento cuesta 60 minutos. Algunos encuentros dan o quitan luz. Moverse entre paradas no cuesta.
- La luz se ve siempre como un sol que recorre un arco, con la hora actual.
- **Cae la noche** cuando la luz llega a cero: desde entonces cada batalla rival cuesta un 10 % más de presupuesto por cada hora de retraso empezada, hasta un máximo del 50 %. La senda no termina; se vuelve más dura.
- Llegar al final con luz da puntos, y es una de las condiciones del día perfecto.

Por qué funciona:

| Tentación del jugador | Lo que cuesta |
|---|---|
| Dejar un enemigo vivo y curarse con el sanador antes de rematarlo | Cada cura son 8 UT; el reloj de partida sigue corriendo |
| Esperar a que el rival venga | Cada «Esperar» son 5 UT de luz |
| Fallar «¡A por ellos!» | 22 UT de luz |
| Descansar en cada campamento | 60 minutos cada vez |

El jugador ya sabe leer UT desde la primera partida. La Senda solo le dice que también cuentan cuando acaba la batalla.

## 8. Economía

### 8.1 Provisiones

| Ingreso | Provisiones |
|---|---|
| Batalla ganada | 12 |
| Élite ganada | 20 |
| Jefe vencido | 30 |
| Rapidez: por cada 10 UT por debajo de 60 | +1 (máximo +4) |

| Gasto en el mercado | Precio |
|---|---|
| Reclutar una unidad (3 ofertas por mercado, sorteadas; rango 1 en Alba, rango 1 o 2 después) | Su coste en puntos (coste base × multiplicador de rango) |
| Reliquia | 25–40 |
| Enseñanza de arma / hechizo / apoyo | 15 / 20 / 30 |
| Curar del todo a una unidad | 8 |
| Quitar una cicatriz | 25 |

El precio de reclutar es el coste en puntos que ya calibra el point-buy ([[DEC-038]]): si mañana se rebalancea una unidad, su precio en La Senda se ajusta solo.

Un jugador medio ingresa entre 150 y 200 provisiones por senda: dan para 2 reclutas, 2 reliquias y 2 enseñanzas, no para todo. Elegir en qué gastar es la decisión.

### 8.2 Botín tras la batalla

Se ofrece 1 entre 3 opciones sorteadas con la semilla:

| Opción | Efecto |
|---|---|
| Galón | +1 galón a la unidad que elijas |
| Vendas | Toda la compañía recupera un 40 % de sus PV |
| Provisiones | +10 provisiones |
| Enseñanza | Un arma, hechizo o apoyo concreto para la unidad que elijas (poco frecuente) |

### 8.3 Campamento

Se elige una acción:

| Acción | Efecto | Coste |
|---|---|---|
| Descansar | Toda la compañía recupera el 50 % de sus PV | 60 minutos de luz |
| Entrenar | Una unidad gana 2 galones | 60 minutos de luz |
| Seguir de largo | Nada | Nada |

### 8.4 Encrucijadas

Encuentros en datos: un texto corto y 2 o 3 opciones cuyos efectos salen de un vocabulario cerrado (provisiones, luz, curar, herir, galón, cicatriz, reliquia, reclutar, modificador de la siguiente batalla). Diez para la primera versión:

| Encuentro | Opciones |
|---|---|
| El puente roto | Dar un rodeo (−90 min de luz) · Vadear (una unidad al azar pierde el 30 % de sus PV) |
| El desertor | Acogerlo (se une un soldado con una cicatriz) · Dejarlo ir (+5 provisiones) |
| La curandera del camino | Pagar 10 (quita una cicatriz) · Aceptar su infusión (cura un 30 % a todos) |
| El atajo del desfiladero | Tomarlo (+90 min de luz, la siguiente batalla es una emboscada) · Seguir el camino |
| La hoguera ajena | Compartirla (cura un 20 %, −30 min) · Saquearla (+12 provisiones, la siguiente batalla lleva refuerzos) |
| El mercader perdido | Escoltarlo (−60 min, una reliquia al azar) · Indicarle el camino (+6 provisiones) |
| Entrenamiento al alba | Una unidad gana 2 galones y empieza la siguiente batalla con un 20 % menos de PV · Dejarlas dormir |
| La ofrenda del túmulo | Ofrecer 15 provisiones (una enseñanza de apoyo) · Pasar de largo |
| El veterano sin compañía | Contratarlo por 20 (se une una unidad de rango 2) · Escuchar sus historias (+1 galón a una unidad) |
| Tormenta | Refugiarse (−60 min) · Seguir (la siguiente batalla tiene barro) |

## 9. Dinámicas que se buscan

| Dinámica | De qué reglas sale | Qué siente el jugador |
|---|---|---|
| **Ritmo contra seguridad** | Luz del día + heridas que se arrastran | «Puedo curarme, pero se me va la tarde» |
| **Veteranos contra reserva** | Galones solo para quien despliega + cicatrices si cae malherida | «Mi mejor unidad está tocada: ¿la arriesgo o saco a la novata?» |
| **Formación contra dispersión** | Apoyos con aura enseñables + rivales que cazan sanadores | «Juntos pegan más, pero un mal turno los alcanza a todos» |
| **Ruta de riesgo** | Élites con reliquia frente a caminos tranquilos; campamento antes del jefe | «Esa reliquia me arregla la senda… si salgo entero» |
| **Anchura contra profundidad** | Provisiones escasas: reclutar o mejorar | «¿Sexta unidad o tercer apoyo?» |
| **Apego** | Nombre propio, historial, cicatrices y epitafio | «A Berta no la pierdo» |

Estrategias dominantes que el diseño vigila, y su freno:

| Estrategia degenerada | Freno |
|---|---|
| Curarse sin límite antes de rematar al último rival | Cada UT es luz; la noche encarece las batallas |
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
| Minuto de luz sobrante al final | 2 |
| Unidad viva al final | 150 |
| Cicatriz | −50 |
| Unidad muerta | −200 |

**Día perfecto**: vencer al jefe del Ocaso con luz, sin muertes y sin cicatrices. Es el logro mayor del modo.

Al terminar se muestra la crónica de la senda y un texto para compartir, como en el reto diario:

```text
PerfectDay · La Senda · semilla 482913
Ocaso alcanzado a las 17:20 · 9 batallas · 0 muertes
5 240 puntos · Día perfecto
```

### 10.2 Crónica y desbloqueos

Lo que se conserva entre sendas es **variedad, no fuerza**: una compañía nueva nunca empieza más fuerte por haber jugado más.

| Hito | Desbloquea |
|---|---|
| Terminar el acto Alba | Compañía «Los Errantes» (3 unidades al azar) |
| Vencer al jefe del Ocaso | Compañía «La Vieja Guardia» (2 unidades de rango 2) y la ascensión 1 |
| Vencer con cada compañía | Su estandarte en la crónica (solo decorativo) |
| Cada ascensión superada | La ascensión siguiente (hasta 5) |

**Ascensiones** (dificultad opcional acumulativa): 1) 60 minutos menos de luz; 2) élites un 15 % más caras; 3) las caídas vuelven con el 10 % de los PV; 4) el mercado es un 25 % más caro; 5) el jefe final cuesta un 20 % más.

**Senda del día**: una senda con la semilla de la fecha, igual para todos, junto al reto diario. En la primera versión guarda la mejor puntuación local; la clasificación en servidor llega con O3-4.

## 11. Experiencia de usuario

### 11.1 Pantallas

| Pantalla | Contenido |
|---|---|
| Inicio de La Senda | Continuar senda guardada, senda nueva (semilla opcional), senda del día, crónica |
| Elección de compañía | Las tres compañías con sus unidades, estilo y provisiones |
| Mapa de la senda | El acto con sus paradas y caminos, sol y hora, provisiones, compañía resumida |
| Antes de la batalla | Rival (nombre, perfil, ejército), mapa, modificador, a quién despliegas y dónde |
| Batalla | La pantalla de partida de siempre, con la hora del día en la cabecera |
| Tras la batalla | Informe de batalla, caídas y cicatrices, galones, luz gastada |
| Botín y ascensos | Elegir 1 de 3; elegir atributos al subir de rango |
| Campamento, mercado, encrucijada | Una pantalla por tipo, con el coste de cada opción a la vista |
| Fin de la senda | Crónica, puntuación, desbloqueos, compartir, «otra senda» |

### 11.2 Decisiones del jugador fuera de la batalla

La presentación incluye una maqueta de cada pantalla (sección «Tus decisiones»).

| Cuándo | Qué decide | Qué pone en juego |
|---|---|---|
| En el mapa de la senda | Por qué camino sigue | Riesgo (élite, con reliquia) contra seguridad (campamento, mercado) |
| Antes de cada batalla | Qué unidades despliega y dónde | Galones para las que entran; cicatriz si una entra malherida y cae |
| Tras cada batalla | Un botín entre tres | Curar ahora, mejorar una unidad o ahorrar provisiones |
| Cuando una unidad asciende | Qué atributo sube, punto a punto | La especialización de esa unidad para el resto de la senda |
| En un campamento | Descansar, entrenar o seguir de largo | Una hora de luz |
| En un mercado | Reclutar, comprar reliquias o enseñanzas, curar | Provisiones, que no alcanzan para todo |
| En una encrucijada | Una opción entre dos o tres | Luz, provisiones, PV o una ventaja o desventaja para la siguiente batalla |
| En cualquier momento | Seguir o abandonar la senda | La puntuación conseguida hasta ahí |

### 11.3 Principios

- **El coste siempre a la vista**: toda opción muestra lo que cuesta en luz, provisiones o riesgo antes de elegirla.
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
| Retirada de una batalla perdida | Se valorará tras probar la dificultad |

## 13. Requisito e historias de usuario propuestos

Los da de alta la sesión principal en `okf/requisitos` y `okf/hu` en la fase 0 del plan ([[ESP-009]] §5), antes de la ronda 1.

```text
ID:           REQ-075
Título:       La Senda (modo roguelite)
Descripción:  El juego ofrece un modo de un jugador en el que una compañía persistente
              recorre una senda de paradas generada con una semilla, encadenando batallas
              contra la IA, con heridas, galones, botín, luz del día y derrota definitiva.
Criterios:    - Misma semilla, misma compañía y mismas decisiones producen la misma senda.
              - Las unidades conservan atributos, heridas, galones y cicatrices entre batallas.
              - La derrota en una batalla termina la senda.
              - La senda se guarda sola y se puede continuar tras cerrar el navegador.
              - Todo el contenido (compañías, reliquias, encuentros, rivales, números) está en datos.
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
Escenario:    Ana pulsa «La Senda», elige «La Guardia» y ve el mapa del acto Alba.
Happy Path:   Se crea la senda con su semilla, se guarda y se muestra el mapa con la hora 06:00.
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
Beneficio:    planificar la ruta según el estado de su compañía y la luz que queda
Descripción:  El mapa del acto muestra todas las paradas, su tipo y los caminos. Solo se
              pueden elegir las paradas conectadas con la última visitada.
Escenario:    Ana ve que el camino de arriba pasa por una élite y el de abajo por un mercado.
Happy Path:   Al elegir una parada válida se abre su pantalla (batalla, campamento, mercado
              o encrucijada) y la parada queda marcada como visitada.
Errores:      Una parada no conectada no se puede elegir y explica por qué.
Criterios:    - Se ven el tipo de cada parada y los caminos de todo el acto.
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
              atributos y heridas; al ganar se aplican caídas, cicatrices, galones, luz
              gastada y provisiones; al perder termina la senda.
Escenario:    Ana despliega 3 unidades, gana en 52 UT y pierde a su lancero, que estaba sano.
Happy Path:   El lancero vuelve con el 25 % de sus PV y sin cicatriz, las desplegadas ganan
              galones, la hora avanza 52 minutos y se ofrece el botín.
Errores:      Si la compañía pierde, se muestra el fin de la senda con su crónica. Si se
              cierra el navegador a mitad de batalla, al volver se retoma en el mismo punto.
Criterios:    - Los PV iniciales de cada unidad son los que tenía al acabar la batalla anterior.
              - Una unidad que cae habiendo empezado malherida recibe una cicatriz.
              - Una unidad con 2 cicatrices que recibe otra muere.
              - La luz baja exactamente el reloj de partida final.
Dependencias: Mandatory: HU-042, HU-031
              Weak: HU-028
```

```text
ID:           HU-044
Título:       Hacer crecer la compañía
Actor:        Jugador
Acción:       elige botín, asciende unidades, recluta, compra reliquias y enseñanzas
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
Título:       Administrar la luz del día
Actor:        Jugador
Acción:       consulta la hora y decide cuándo gastar luz en descansar o en alargar una batalla
Beneficio:    que el tiempo sea un recurso también entre batallas
Descripción:  La cabecera muestra el sol y la hora. Las batallas y los descansos consumen
              luz; cuando se acaba cae la noche y los rivales cuestan más.
Escenario:    Ana llega al tercer acto a las 16:40 y decide no descansar antes del jefe.
Happy Path:   Cada opción muestra su coste en minutos antes de elegirla y la hora se actualiza.
Errores:      Con la noche caída, la pantalla previa a la batalla avisa del recargo rival.
Criterios:    - La senda empieza con 720 minutos de luz.
              - Descansar cuesta 60 minutos y cura el 50 % de los PV.
              - Con luz negativa el presupuesto rival sube un 10 % por hora empezada, hasta el 50 %.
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
Happy Path:   «Continuar» la devuelve al mercado con la misma compañía, luz y provisiones.
Errores:      Una senda guardada con un formato antiguo o dañado no se carga: se avisa y se
              ofrece empezar otra, sin romper la pantalla.
Criterios:    - La puntuación sigue la tabla de §10.1 de ESP-008.
              - El día perfecto exige victoria final, luz sobrante, cero muertes y cero cicatrices.
              - Los desbloqueos no dan ventaja de fuerza a la siguiente senda.
Dependencias: Mandatory: HU-043
              Weak: HU-022
```

## 14. Números de partida y cómo se calibran

Todos los números de este documento son valores iniciales que viven en datos. Antes de darlos por buenos, el simulador juega miles de sendas con jugadores automáticos ([[ESP-009]] §6). Objetivos de calibración:

| Indicador | Objetivo |
|---|---|
| Sendas ganadas por el jugador automático «cauto» | 25–40 % |
| Sendas ganadas por el jugador automático «aleatorio» | Menos del 5 % |
| Parada mediana en la que pierde el «cauto» | En el segundo acto |
| Sendas ganadas que llegan antes de la noche | 40–60 % |
| Ganadas con cada compañía inicial | Diferencia máxima de 10 puntos entre compañías |
| Muertes definitivas por senda ganada | Entre 0,5 y 1,5 |
| Opción de botín más elegida por el jugador «codicioso» | Ninguna por encima del 45 % ni por debajo del 8 % |
| Duración de una senda completa jugada por una persona | 45–60 minutos |
