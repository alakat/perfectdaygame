---
id: ESP-014
type: especificacion
title: "Eventos de La Senda: recursos, tiradas, costes y ficha de diseño"
status: borrador
tags: [senda, eventos, encrucijada, encuentro, diseno]
relations:
  traces_to: [MACRO-SENDA-LARGA]
  refines: [ESP-010]
  depends_on: [LORE-001]
  related: [DEC-135, DEC-136, DEC-130, DEC-131, DEC-132, DEC-133, DEC-134, DEC-061, DEC-069, DEC-124]
---
# ESP-014 — Eventos de La Senda: reglas de diseño

Reglas con las que se diseñan las 30 encrucijadas y los 24 encuentros de MACRO-02 ([[DEC-130]]), según las
instrucciones de Miki del 2026-12-16 ([[DEC-132]], [[DEC-133]], [[DEC-134]]). El trasfondo es el de
[[LORE-001]]. Las fichas viven en `okf/plan/senda/eventos/*.json` y en la web «Eventos de La Senda»; a
`senda.json` solo pasan las aprobadas por Miki.

## 1. Los dos tipos de evento

| | Encuentro | Encrucijada |
|---|---|---|
| Qué es | Algo que **le ocurre** a la compañía y escapa a su control | Una **decisión** del jugador |
| Cuándo | De noche: marcha nocturna o acampada al raso | Parada del mapa |
| Peso | Ligero | Mayor que el de un encuentro, siempre |
| Elección | No siempre. Si no hay, se presenta ya resuelto | Siempre, 2 o 3 opciones |
| Tirada | **Siempre** | Opcional, por opción |
| Coste | No | Puede tenerlo, para permitir premios potentes |
| Reparto por tono | 19 negativos, 4 grises, 1 positivo ([[DEC-136]]) | 6 negativas, 6 positivas, 18 grises |
| Interfaz | Widget emergente con viñeta | Vista propia con lámina |

**Flujo del encuentro sin elección:** la tirada se ejecuta antes de mostrar nada; el widget enseña el
suceso con el resultado ya decidido. La interfaz puede retrasar el resultado un instante para dar
dramatismo. **Flujo del encuentro con elección:** se enseñan las opciones, el jugador elige y después se
lanza la tirada de esa opción. **Las probabilidades nunca se enseñan al jugador** (ni porcentajes ni
palabras como «probable»): el texto de la opción describe el riesgo en términos del mundo.

**Encrucijada:** cada opción apunta a un **recurso distinto**: la elección decide qué recurso se toca
(provisiones o una mini, tiempo o una reliquia). Una opción puede pedir un **coste** que se paga al
elegirla, antes de cualquier tirada.

**Tono** (glosario, «tono del evento»). Encrucijada negativa: ninguna opción da, se elige el mal menor.
Positiva: ninguna opción quita ni cuesta. Gris: cada opción da y quita (el coste cuenta como quitar). En
el encuentro el tono se mide sobre el conjunto de resultados de la tirada: negativo si ningún resultado
da; gris si hay resultados que dan y otros que quitan; positivo si ninguno quita.

## 2. Recursos que toca un evento

> Retirado por DEC-137: la referencia al plazo (330) en la fila de Tiempo; ya no hay plazo. Se conserva como historial.

| Recurso | Se puede | Cifras de referencia |
|---|---|---|
| **Provisiones** | Ganar y perder | Pequeño 5-10, medio 12-20, grande 25-40 (una batalla da 8; una plaza cuesta 240) |
| **Tiempo** (tramos) | Solo gastar de más; no se recupera. Sí se puede abaratar la marcha siguiente | Pequeño 1-2, medio 3-4, grande 5-8 (el día tiene 40; el plazo, 330) |
| **Reliquia** | Ganar y perder, ambos raramente, según su Tier (§3) | — |
| **Plaza de despliegue** | Perder: siempre temporal. Ganar: temporal o fija | Temporal: 1 a 3 batallas. Fija: premio máximo, con coste alto |
| **Ruta** | Cambiar una parada por otra, acortar o alargar el acto, revelar | Infrecuente: unos 6 eventos de los 45 |
| **Unidades de la compañía** («minis») | Lo de abajo | — |

Sobre las unidades de la compañía:

| Efecto | Notas de diseño |
|---|---|
| Ganar o perder una unidad | Extremo. Ganar: recluta, a menudo con tara (herida, cicatriz, rango 1). Perder: solo en encrucijadas y como opción elegida o coste, nunca por una tirada sin elección |
| Ganar o perder una enseñanza | Perder es raro; puede ser temporal |
| Ganar experiencia | 10-30 por unidad (una batalla da 10; el primer umbral es 120). En encrucijada, con coste; ver [[DEC-134]] |
| Ascender un rango | Premio máximo. **Siempre con precio**: la unidad se ausenta (medio día = 20 tramos, o 3 paradas), provisiones (60 o más), sacrificar otra unidad o una reliquia |
| Vida | Herir 10-30 % a una o 5-15 % a todas; excepcionalmente la mitad de la vida a una unidad, solo como peor resultado de una tirada ([[DEC-136]]). Ninguna herida de evento deja a la unidad por debajo de 1 PV. Curar como máximo 20 % y nunca en un evento negativo. La cura de un evento no cuenta para el límite de [[DEC-124]] |
| Estados de la senda | Poner o quitar aflicciones (negativas) y bendiciones (positivas, término nuevo) |
| Cicatrices | Poner o quitar cicatrices negativas (−1 a un atributo) y positivas (+1, novedad) |
| Ausencia | La unidad sale de la compañía N paradas o N tramos y vuelve. Es coste, no castigo de azar |

## 3. Tier de las reliquias ([[DEC-133]])

Cuatro calidades: **S, A, B y C**. Hoy las 32 reliquias se consideran **Tier B** hasta que se clasifiquen.

| Tier | Frecuencia en eventos | Cómo se gana | Cómo se pierde |
|---|---|---|---|
| C | La más frecuente | En cualquier evento, incluso en un encuentro | En cualquier evento, incluso en un encuentro |
| B | Menos que C | Encrucijada, con coste o riesgo | Encrucijada, o encuentro raro |
| A | Menos que B | Encrucijada con coste alto y tirada | Solo como coste elegido en una encrucijada |
| S | La más rara | **Solo superando una prueba o un combate** | Nunca por un evento |

De los 45 eventos, tocan reliquias unos 10: 5 de Tier C, 3 de B, 1 o 2 de A y 1 de S. **Prueba**: tirada
difícil dentro de una encrucijada, con modificadores por unidades, enseñanzas y reliquias. **Combate**: la
opción lanza una batalla especial y el premio se cobra al ganarla.

## 4. Tirada

- Una tirada tiene de 2 a 3 **resultados**, cada uno con su probabilidad (suman 100), su texto y sus
  efectos. El primero es el mejor para el jugador.
- **Modificadores**: una unidad, una enseñanza o una reliquia de la compañía suma o resta puntos a la
  probabilidad del mejor resultado (y los quita o da al peor). De 0 a 4 por tirada, entre ±10 y ±25.
  Deben tener sentido en el mundo.
- En un encuentro sin elección, la tirada es del evento. En un evento con elección, cada opción que tenga
  azar lleva la suya.
- **Toda pérdida pasa por tirada** ([[DEC-135]]): una opción de encrucijada solo puede ir sin tirada si no
  hace perder nada (solo coste pagado al elegir y ganancia segura). Si la opción puede hacer perder algo,
  lleva tirada siempre y la pérdida está en sus resultados, nunca fija en la opción. Excepción: la opción
  que lanza un combate, que se resuelve en la batalla.

## 5. Efectos en datos

Ya existen en `senda.json`: `provisiones {cantidad}`, `reloj {tramos}`, `herir {fraccion, a}`,
`curar {fraccion, a}`, `experiencia {cantidad, a}`, `afliccion {accion, id, a}`,
`cicatriz {accion, a}`, `maldicion {accion, id}`, `reliquia {id}`, `ensenanza {id, tipo}`,
`reclutar {unidad}`, `modificadorSiguiente {id}`, `marchaSiguiente {factor}`, `azar {prob, si, no}`.
`a` vale `azar`, `elegida` o `todas`. Aflicciones: `fiebre`, `torcedura`, `miedo_a_la_oscuridad`,
`deslumbrada`, `agotamiento`, `desanimo`. Modificadores de batalla: `emboscada`, `barro`, `moral_alta`,
`enemigo_exhausto`, `refuerzos`.

**Efectos nuevos** que piden estas reglas (se marcan con `"nuevo": true`; el motor no los tiene):

| Efecto | Significado |
|---|---|
| `reliquia {accion: dar o quitar, tier, clase}` | Reliquia al azar de ese Tier; `clase`: reliquia, pacto o maldicion |
| `plaza {delta, batallas}` | ±1 plaza de despliegue durante N batallas; `batallas: 0` = fija |
| `ruta {accion, ...}` | `acortar {etapas}`, `alargar {etapas}`, `cambiarParada {a: tipo}`, `revelar {etapas}` |
| `ausentar {a, paradas o tramos}` | La unidad sale de la compañía y vuelve sola |
| `expulsar {a}` | La unidad abandona la compañía para siempre |
| `ascender {a}` | La unidad sube un rango |
| `ensenanza {accion: quitar, a, batallas}` | Pierde una enseñanza; con `batallas`, temporal |
| `cicatriz {accion: poner, signo, attr, a}` | Cicatriz positiva (+1) o negativa (−1) |
| `bendicion {accion, id, a, batallas}` | Estado positivo temporal de una unidad |
| `combate {rival, premio}` | Lanza una batalla especial; el premio se cobra al ganar |

Bendiciones propuestas (espejo de las aflicciones): `temple` (+1 de defensa), `brio` (+1 de iniciativa),
`ojo_de_noche` (+1 de ataque en batallas que empiezan de noche), `aliento_de_irsa` (empieza la batalla
con +15 % de PV por encima de los que tuviera, sin pasar del máximo), `inspirada` (gana el doble de
experiencia).

### 5.1 Daño a las unidades en los encuentros ([[DEC-136]])

Los encuentros dañan a las unidades por tres vías, además de la herida:

- **Aflicción sobre un atributo** (temporal, −1): Dedos helados (ATQ, 3 batallas), Magulladura (DEF, 2),
  Frío de cripta (RES, 3), Torcedura (MOV, 2) y Agotamiento (INI, 2). Las tres primeras son nuevas.
- **Cicatriz negativa** (permanente, −1 a un atributo). No recae en una unidad que ya tenga 2 cicatrices
  ([[DEC-056]]): se elige otra y, si todas las tienen, se cambia por una herida del 30 %.
- **Herida de la mitad de la vida**, como peor resultado de una tirada.

## 6. Ficha de un evento (JSON)

```json
{
  "id": "snake_case_sin_tildes",
  "tipo": "encrucijada | encuentro",
  "nombre": "Nombre corto",
  "tono": "negativo | gris | positivo",
  "actos": ["marca", "paso", "ciudadela"],
  "lugar": "Lugar del canon o «cualquier camino»",
  "frecuencia": "comun | normal | infrecuente | rara",
  "recursos": ["provisiones", "tiempo", "reliquia", "maldicion", "plaza", "ruta", "mini", "ensenanza", "experiencia", "rango", "vida", "estado", "cicatriz", "modificador"],
  "tier": "C | B | A | S (solo si toca reliquias)",
  "texto": "Lo que lee el jugador: 2-4 frases, segunda persona del plural, presente.",
  "descripcion": "Explicación rica para Miki, 120-220 palabras: situación, quién, por qué ocurre aquí, qué está en juego y por qué las opciones pesan lo que pesan.",
  "lore": "1-3 frases: qué elementos del canon usa y qué presagia.",
  "impacto": "1-2 frases: qué cambia en la partida y cuánto pesa.",
  "estiloVisual": "En español, 2-4 frases: encuadre, hora y luz, paleta, elemento principal, ambiente.",
  "promptImagen": "En inglés, 60-110 palabras: la misma escena, concreta y dibujable. Sin texto en la imagen.",
  "checklist": ["3-5 puntos en español que la imagen debe cumplir"],
  "tirada": { "nota": "", "resultados": [], "mods": [] },
  "opciones": [
    {
      "id": "snake_case",
      "texto": "Lo que lee el jugador en el botón, sin cifras de probabilidad",
      "recurso": "el recurso principal al que apunta",
      "coste": "texto del coste que se paga al elegir, o \"\"",
      "costeEfectos": [],
      "gana": "texto con cifras, o \"\"",
      "pierde": "texto con cifras, o \"\"",
      "efectos": [],
      "tirada": { "nota": "", "resultados": [ { "nombre": "", "prob": 60, "texto": "", "gana": "", "pierde": "", "efectos": [] } ], "mods": [ { "tipo": "mini | habilidad | reliquia", "ref": "id", "bono": 15, "nota": "" } ] }
    }
  ]
}
```

- `tirada` a nivel de evento: solo en el encuentro sin elección (y entonces `opciones` es `[]`).
- En una opción con tirada, `pierde` de la opción va vacío: toda pérdida está en los resultados ([[DEC-135]]). `gana` y `efectos` de la opción solo recogen la ganancia segura, la que no depende de la tirada.
- `costeEfectos` y `efectos` usan el vocabulario del §5.

## 7. Arte

Estilo «Cartucho isométrico» ([[DEC-089]]): pixel art de 16 bits, fantasía oscura con un toque manga,
serio, nada infantil. **Lámina** de encrucijada: escena amplia 16:9 con el lugar y, si hace falta,
figuras pequeñas; a cualquier hora. **Viñeta** de encuentro: un solo motivo en primer plano, de noche,
más oscura y fría, con un único punto de luz (hoguera, farol, luna o azul ánima). Sin texto. Sin cruces
(el símbolo sagrado de Velmora es el sol velado).
