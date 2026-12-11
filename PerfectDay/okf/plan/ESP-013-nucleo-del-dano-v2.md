---
id: ESP-013
type: especificacion
title: "Núcleo del daño v2: daño determinista, crítico condicional, reescala y refuerzo diario"
status: borrador
tags: [especificacion, reglas, combate, daño, balance, senda, conjunto-de-reglas, ola-2]
relations:
  refines: [ESP-010]
  depends_on: [ESP-012]
  traces_to: [REQ-004, REQ-007, REQ-014, REQ-082]
  implemented_by: [packages/content/data/reglas.json, packages/content/src/reglas.ts, packages/rules-core/src/formulas.ts, packages/rules-core/src/engine.ts, packages/rules-core/src/reglas.ts, packages/senda/src/refuerzo.ts, packages/content/data/senda.json]
  related: [ANALISIS-FEEDBACK-DANO, DEC-006, DEC-007, DEC-018, DEC-027, DEC-048, DEC-072, DEC-074, DEC-082, DEC-083, DEC-085, DEC-095, DEC-096, DEC-097]
---

# ESP-013 — Núcleo del daño v2

> Diseño de la «ola 2» aprobada por Miki el 2026-12-08 sobre el análisis [[ANALISIS-FEEDBACK-DANO]]: daño sin tirada de impacto (D-1), un solo crítico condicional y visible, sin roce (D-2), reescala con una sola fórmula para todos (D-3) y refuerzo diario de los rivales de La Senda (P-03). D-9 (rango sin azar) queda fuera: los puntos de rango se siguen sorteando. Vale para todos los modos: La Senda, en línea, puzles, reto diario y práctica. Las decisiones se registran como DEC-096 (fórmula v2 y conjunto de reglas conmutable) y DEC-097 (refuerzo diario). Estado: **borrador, implementado** en la rama `perfectday/exp-ola2` con v2 activo por defecto y v1 a un valor de configuración; la calibración y sus desviaciones están en el anexo A. Pendiente de la prueba jugando de Miki y de registrar DEC-096 y DEC-097.

## 1. Requisito de fondo: todo cambio de mecánica se puede deshacer

Miki: «Es importante que podamos hacer rollback de cualquier cambio sobre las mecánicas del juego». Por eso las reglas nuevas no sustituyen a las actuales en el código ni en los datos: forman un **conjunto de reglas** («v2») que se activa con un valor de configuración, junto al conjunto original («v1»), que se conserva íntegro con sus datos y sus tests.

## 2. Fórmula v2

Con las cuatro piezas activas, el daño de un golpe (arma, contraataque o hechizo de daño) es:

```text
bruto   = max(dañoMín ; coef·FUE_atacante + fuerza_arma − RES_defensor) − caída_daño·distancia   (suelo 0)
impacto = max(0,1 ; 1 + 0,1·(ATQ_atacante − DEF_defensor) − caída_impacto·distancia)
daño PV = redondeo(bruto × impacto × (crítico ? multCrítico : 1) × escalaDaño)
PV máx. = redondeo(VIT × escalaPV)
```

- No hay ninguna tirada: mismo estado, mismo daño. El golpe no consume tiradas del generador de la partida (el suceso lleva `rolls: []`).
- Los atributos son los efectivos de siempre (base, puntos de rango, estados alterados y apoyos; DEC-007, DEC-027). En los hechizos de daño la fuente y la defensa son AM, como en v1.
- Redondeo al entero más cercano, mitades hacia arriba (DEC-027), una sola vez, al final.
- Valores calibrados (anexo A): `escalaDaño = 15`, `escalaPV = 30`, `multCrítico = 1,5`, `dañoMín = 0,34` (5 PV antes del impacto), impacto base 1 y mínimo 0,1 para todos.

Es la fórmula de dos fases de v1 (DEC-006) sin sus tres fuentes de azar (tirada de impacto, crítico y roce por tirada) y sin sus dos variantes ocultas (impacto base 0,4 y daño mínimo 0,5 de los rivales de La Senda). Lo que no cambia: coste en UT, alcance, áreas y su caída por distancia, contraataque único, estados al golpear, fallo de los hechizos (su tirada de lanzamiento se mantiene: afecta a si el hechizo sale, no a cuánto daño hace), «¡A por ellos!», veneno y demás daños porcentuales (se calculan sobre los PV máximos, así que siguen la escala sola), y el sorteo de los puntos de rango.

Las curas (`heal`: coef × atributo) se miden en vida y usan la escala de PV: una Cura de AM 2 recupera 60 PV, como mucho el daño sufrido (en v1 las dos escalas eran la misma). Los daños planos (`flatDamage`) usan la escala de daño.

## 3. Crítico condicional (D-2)

Un golpe es **crítico** si se cumple al menos una de estas tres condiciones, todas visibles en el tablero antes de golpear:

1. **Ataque preparado:** el golpe es el impacto diferido de un ataque preparado.
2. **Objetivo con un estado alterado perjudicial:** el objetivo tiene activo un estado con algún modificador negativo (resta o multiplica por menos de 1) o con daño periódico (veneno, sangrado, llamas…). Un estado solo beneficioso (Coraza arcana) no cuenta.
3. **Golpe con apoyo:** el atacante recibe, para ese golpe, un apoyo ofensivo con efecto (el aura de una aliada viva que le cubre; quien da el apoyo no se apoya a sí mismo, como siempre).

Reglas de cierre:

- Hay un solo crítico: las condiciones no se acumulan (dos condiciones dan el mismo multiplicador que una) y no existe el roce.
- El multiplicador es uno para todo el juego (`multCrítico`); un arma puede declarar el suyo en los datos (ninguna lo hace de partida).
- Vale igual para armas, contraataques y hechizos de daño, y para cada objetivo de un área por separado (la condición 2 se mira en cada objetivo).
- Las condiciones se evalúan en el momento del impacto con el estado de ese momento (como los atributos de un ataque preparado, que ya se resolvían así).
- El suceso del golpe dice que fue crítico y por qué (`critBy`: `preparado`, `estado`, `apoyo`), para el registro y el pronóstico.
- Cada condición se puede apagar por separado en la configuración.

## 4. Escalas (D-3)

| Magnitud | v1 | v2 |
|---|---|---|
| PV máximos | VIT × 100 | VIT × 30 |
| Daño | bruto × impacto × mult × 100 | bruto × impacto × mult × 15 |
| PM | AM × 100 | sin cambio |
| Soldado (VIT 2) | 200 PV | 60 PV |
| Espada de soldado contra soldado | 75–900 (media 315) | 45, siempre |
| Hacha de goliath contra soldado | 28–3 920 (media 763) | 61, siempre (preparada, luego crítica) |

El ejemplo orientativo del análisis (soldado de 60 PV, espada de 30, hacha de 63) se cumple en el soldado y en el hacha; la espada queda en 45 porque con la proporción 30/10 la compañía de La Senda hacía la mitad de daño relativo que con v1 y los rivales, con el suelo de atributos en 1, no se podían debilitar más (anexo A, punto 2). Dos espadazos siguen tumbando a un soldado.

Objetivo de sensación: una unidad base cae en dos o tres golpes de otra equivalente; un ataque preparado fuerte puede matar de un golpe, pero se ve venir en la línea de tiempo.

Con D-3 se retiran las tres muletas de La Senda: el impacto base 0,4 y el daño mínimo 0,5 de las armas y hechizos rivales (pasan a los valores comunes) y la VIT mínima 2 de la compañía (`compania.supervivencia` deja de actuar: VIT mínima 1 y factor 1). Las unidades de la compañía y las rivales con los mismos atributos y la misma arma hacen exactamente el mismo daño.

## 5. Cómo queda cada arma y hechizo

Daño de referencia: la unidad que la lleva de serie, con atributos base (rango 1 sin puntos), contra un Soldado base (DEF 2, RES 1, AM 1; 60 PV). «Crítico» es el mismo golpe con cualquiera de las tres condiciones.

| Acción | Quién | Fuerza | v2 normal | v2 crítico | Golpes para tumbar al Soldado | Nota |
|---|---|---|---|---|---|---|
| Espada | Soldado | 3 | 45 | 68 | 2 | |
| Lanza | Lancero | 2 | 27 | 41 | 3 (2 con crítico) | alcance 2 |
| Arco | Arquero | 1 | 17 | 25 | 4 (3 con crítico) | alcance 2–3, ATQ 3 |
| Daga | Arquero, sanadores, mago | 0 | 5–6 | 7–8 | 10 o más | daño mínimo |
| Daga envenenadora | Asesino | 3 | 60 | 90 | 1 | aplica Envenenado: el siguiente golpe a ese objetivo ya es crítico |
| Daga paralizante | Asesino | 3 | 60 | 90 | 1 | aplica Paralizado: ídem |
| Hacha | Goliath | 2 (antes 4) | — | 61 | 1 | siempre preparada (8 UT), luego siempre crítica; pierde el doble coeficiente de FUE (`sourceCoef` 2 → 1) y baja su fuerza de 4 a 2: su golpe viene del crítico visible |
| Cañón | (ninguna de serie) | 5 | — | según AM | — | preparado (18 UT), área con caída por distancia |
| Proyectil mágico | Mago | 0 | 41 | 61 | 2 | AM 4 contra AM 1; fallo de lanzamiento 10 % |
| Cura | Druida, Curandero | — | 60 PV | — | — | AM 2 × 30; no es golpe: no tiene crítico |
| Parálisis | (enseñable) | — | — | — | — | aplica Paralizado: abre el crítico por estado |

El asesino (FUE 2, daga de fuerza 3) tumba de un golpe a un soldado sin heridas: es el riesgo abierto 3 del anexo A.

Las armas y hechizos del catálogo de rivales de La Senda usan la misma fórmula. Sus números (VIT y RES de cada unidad rival, coste, presupuesto) se recalibraron (anexo A), porque con v1 estaban ajustados a sus dos muletas. En La Senda, además, el arquero, el asesino y el druida llevan ajustes de unidad declarados (anexo A.2, punto 3): allí el arco del arquero hace 33 y la daga del asesino, 60.

## 6. Refuerzo diario de los rivales (P-03)

Se suma al +5 % de presupuesto rival por día que ya existe (DEC-072), que no cambia:

```text
factor(día) = 1 + porDia × (día − 1)        forma «lineal»
PV máx. rival = redondeo(VIT × escalaPV × factor(día))
```

Día 1 sin cambio, día 2 +10 %, día 3 +20 %. El día es el del reloj de la senda al empezar la batalla.

Miki: «esta regla déjala aparte para poder cambiarla u optimizarla después». Por eso tiene parámetros propios en `senda.json` (`rivales.refuerzoDiario`) y código aislado (`packages/senda/src/refuerzo.ts`):

| Parámetro | Valor | Qué es |
|---|---|---|
| `porDia` | 0,10 | incremento por día; 0 apaga la regla |
| `forma` | `lineal` | `lineal`: 1 + p·(día − 1); `compuesta`: (1 + p)^(día − 1) |
| `aplicaA` | `["vida"]` | a qué se aplica; hoy solo existe `vida` (PV máximos de las unidades rivales) |
| `en` | `["batalla", "elite", "jefe"]` | en qué tipos de parada |
| `max` | 2 | tope del factor |

El refuerzo no toca la VIT (atributo) ni el coste de las unidades: solo sus PV máximos al entrar en la batalla. El veneno y demás daños porcentuales van sobre esos PV máximos reforzados. El mensaje «Nuevo día, los enemigos son más poderosos» añade el refuerzo real del día que empieza, calculado por el núcleo de La Senda (`refuerzoDelDia`).

## 7. Conjunto de reglas conmutable

### 7.1 Dónde vive

`packages/content/data/reglas.json`:

```json
{
  "version": 1,
  "activo": "v2",
  "conjuntos": {
    "v1": { "name": "Reglas originales", "piezas": { "d1": false, "d2": false, "d3": false, "p03": false } },
    "v2": {
      "name": "Núcleo del daño v2",
      "piezas": { "d1": true, "d2": true, "d3": true, "p03": true },
      "critico": { "mult": 1.5, "con": { "preparado": true, "estado": true, "apoyo": true } },
      "escala": { "pv": 30, "dano": 15 },
      "formula": { "impactoBase": 1, "impactoMin": 0.1, "danoMin": 0.34 },
      "catalogo": [
        { "ruta": "weapons.weapon\\.axe.damage.sourceCoef", "valor": 1 },
        { "ruta": "weapons.weapon\\.axe.strength", "valor": 2 }
      ]
    }
  }
}
```

`activo` es EL conmutador: un valor. Vale para servidor, cliente, simulador y tests de integración. Se puede forzar sin editar el fichero con la variable de entorno `PD_REGLAS` (servidor, simulador, tests) o `VITE_PD_REGLAS` (cliente).

### 7.2 Cómo actúa

- `catalog.json` y el catálogo de rivales de `senda.json` no se tocan: son los datos de v1.
- `withRuleset(catálogo, conjunto)` (en `packages/content`) devuelve un catálogo derivado: con v1, el mismo objeto (mismo hash); con v2, una copia con las funciones de impacto y daño transformadas por las piezas activas, las escalas nuevas, los ajustes de `catalogo` y el conjunto resuelto en `rules.reglas`.
- **El conjunto de reglas viaja dentro del catálogo.** El núcleo (`rules-core`) no tiene estado global ni lee configuración: decide por `catalog.rules.reglas`. Un catálogo sin `reglas` se resuelve exactamente con el código de v1. Por eso una partida grabada con un catálogo v1 se repite con reglas v1 aunque el servidor esté en v2.
- La Senda lee las piezas del catálogo de su contexto. `senda.json` lleva un bloque `reglas.d3` con `ajustes` (lista de `ruta = valor` sobre números de la propia configuración: atributos, armas y costes de los rivales, presupuesto, supervivencia, umbral de experiencia) y `ajustesUnidad` (se suman a los de DEC-085), que solo se aplican si D-3 está activa, y `rivales.refuerzoDiario`, que solo actúa si P-03 está activa. Con las reglas originales, `applySendaRuleset` retira el bloque y el refuerzo: la configuración de v1 es byte a byte la de antes (misma huella `configHash`).
- Las unidades publicadas por jugadores y el catálogo de rivales traen funciones originales: el servidor y La Senda les reaplican el conjunto del catálogo base (`withRuleset` es idempotente).

### 7.3 Piezas

| Pieza | Activa | Apagada |
|---|---|---|
| `d1` | el impacto no usa tirada (`luck` 0 en todas las funciones de impacto) | tirada de impacto de v1 |
| `d2` | crítico condicional, sin roce, sin tirada | crítico y roce por tirada, con los umbrales de cada arma |
| `d3` | escalas nuevas, impacto base y daño mínimo comunes, ajustes de `catalogo`, ajustes de `senda.json` y sin supervivencia | escala ×100 y datos de v1 |
| `p03` | refuerzo diario según `rivales.refuerzoDiario` | sin refuerzo |

Cada pieza se puede apagar sola. Combinaciones con sentido: todas (v2), ninguna (v1), v2 sin P-03, y v2 sin D-2. La calibración de La Senda solo está hecha para el paquete completo; cualquier otra combinación funciona y es determinista en lo que le toque, pero no está calibrada.

### 7.4 Rollback, paso a paso

1. Todo a v1: en `packages/content/data/reglas.json`, `"activo": "v1"`. Reconstruir y desplegar cliente y servidor. Nada más.
2. Sin tocar ficheros (prueba rápida o servidor): arrancar con `PD_REGLAS=v1` (y el cliente con `VITE_PD_REGLAS=v1`).
3. Solo una pieza: en `conjuntos.v2.piezas`, poner la pieza a `false` (por ejemplo `"p03": false`).
4. Solo el refuerzo diario, sin tocar `reglas.json`: `rivales.refuerzoDiario.porDia = 0` en `senda.json`.
5. Comprobar: `pnpm test` pasa con cualquiera de los dos valores de `activo`, porque no depende de él: la batería anterior a la ola 2 se ejecuta fijada a v1 (`PD_REGLAS=v1` en la configuración de Vitest de cliente y servidor; los paquetes cargan el catálogo original) y los tests de v2 fijan v2. Los E2E sí usan el conjunto activo.
6. Si se cambian las escalas, la fórmula o las armas de v2: regenerar los puzles (`pnpm --filter @perfectday/sim puzles`) y recalcular los costes de los rivales (`pnpm --filter @perfectday/sim costes`).

## 8. Partidas guardadas y repeticiones

| Dato guardado | Cómo se versiona | Qué pasa al cambiar de conjunto |
|---|---|---|
| Senda en curso (localStorage) | `RunState.reglas`: etiqueta del conjunto con el que se creó (ausente = v1) y `configHash` | Si no coincide con el conjunto activo, no se carga: se descarta con el aviso «Tu senda guardada se jugaba con otras reglas de combate y no se puede continuar» (código `REGLAS_DISTINTAS`). Al volver a v1, una senda guardada con v1 se carga (la configuración de v1 no cambia de hash) |
| Batalla en curso de la senda | va con su senda | se descarta con ella |
| Partidas en línea grabadas (servidor) | `catalogHash` de la partida | el servidor resuelve el catálogo por hash: mantiene el catálogo base de cada conjunto y las instantáneas guardadas; una partida v1 se repite con su catálogo v1. Si el hash no se encuentra, la repetición se rechaza con su error de siempre, no se corrompe |
| Crónica de La Senda (historial, desbloqueos) | no depende de las reglas | se conserva |
| Reto diario (marcas por día) | no se versiona: la marca guarda victoria, UT, supervivientes y puntos (1000 + 150 por superviviente + 5 por UT ahorrada), nada en PV | se conserva; la marca del día en que se cambie de conjunto puede venir de las otras reglas (riesgo menor, anexo A) |
| Puzles resueltos | por id de puzle | se conservan; los puzles tienen datos propios (`puzzles.json` para v1; `puzzles.v2.json` con la pieza D-3: otra semilla, otros PV y su solución recalculada) |
| Tutorial | progreso por número de lección | se conserva |

## 9. Plan de calibración

1. **Línea base v1** con el simulador (`apps/sim`, R3, 1 000 sendas por jugador automático y compañía, los dos modos), guardada en `tests/results/senda-balance/ola2/base-v1-*`.
2. **Estructura** (sin simulador): la tabla de §5 y los duelos entre unidades base cumplen «dos o tres golpes».
3. **Rivales de La Senda**: con v2 y P-03 activos, ajustar por este orden y solo dentro de `senda.json › reglas.d3.ajustes`: (a) VIT y RES de las unidades rivales (los PV rivales valen tres veces menos daño que en v1); (b) fuerza de sus armas; (c) presupuesto base y por parada; (d) umbrales de experiencia si los indicadores 21 a 24 se mueven.
4. **Criterio de cierre**: los indicadores vigentes (DEC-074 con los objetivos de DEC-082 en muerte permanente, y el 35 de DEC-083), en particular los que v1 cumple hoy; «dos golpes o más por baja» (15, 16 y 35) es innegociable. Los indicadores con desviación aceptada por Miki en DEC-074 no deben empeorar de forma apreciable.
5. **Si un indicador no se puede cumplir** sin desvirtuar lo pedido, no se relaja: se documenta en el anexo A y se informa.
6. Al cerrar, `activo` pasa a `v2`.

## 10. Tests

Casos TC-980 a TC-999: determinismo, crítico en cada condición y en su ausencia, fórmula única, escalas, refuerzo diario (días 1, 2 y 3 y regla apagada), conmutador y rollback, carga de guardados de v1, y la propiedad «la previsión contiene al golpe real» con v1 y con v2.

## Anexo A. Resultado de la calibración

### A.1 Valores finales

| Dónde | Valor | Antes (v1) | Por qué |
|---|---|---|---|
| `reglas.json › v2.escala` | PV × 30, daño × 15 | × 100 y × 100 | proporción 2 entre vida y daño: dos espadazos tumban a un soldado |
| `reglas.json › v2.formula.danoMin` | 0,34 (5 PV) | 1 (propias) y 0,5 (rivales) | el daño mínimo es el golpe típico de un rival flojo; con 1 los rivales doblaban su daño relativo |
| `reglas.json › v2.critico.mult` | 1,5 | × 2 o × 4 por tirada | sensibilidad medida: el multiplicador apenas mueve las victorias |
| `reglas.json › v2.catalogo` | hacha: `sourceCoef` 1 y fuerza 2 | 2 y 4 | con crítico fijo hacía 101 PV: mataba a cualquier unidad base y desequilibraba El Círculo |
| `senda.json › reglas.d3.ajustes` | VIT de cada unidad rival = redondeo(VIT × 0,4), mínimo 1; RES = RES − 1, mínimo 1 | VIT 2 a 5, RES 1 a 3 | sus PV valían tres veces menos daño propio que en v1 |
| ídem | martillo de guerra y hacha de carnicero: `sourceCoef` 1 | 2 | como el hacha: su golpe viene del crítico por ataque preparado |
| ídem | coste de cada unidad rival = su coste mínimo de point-buy con v2 | ídem con v1 | convención de v1; con el impacto base común sus armas valen más |
| ídem | `rivales.presupuestoBase` 32 | 35 | compensa el refuerzo diario |
| ídem | `experiencia.umbrales.2` 45 | 40 | primer ascenso en la batalla 3 (indicador 21) |
| ídem | `compania.supervivencia.vitMin` 1 | 2 | se retira la muleta (D-3) |
| `senda.json › reglas.d3.ajustesUnidad` | arquero +1 VIT y +1 FUE; asesino +1 VIT y +1 FUE (anula su −1 de DEC-085); druida +1 VIT | — | ver A.2, punto 3 |
| `senda.json › rivales.refuerzoDiario` | +10 % de vida por día, lineal | — | P-03, tal como lo pide Miki |

### A.2 Lo que la calibración obligó a decidir

1. **La cura se mide en vida.** Con la escala de daño una Cura de AM 2 recuperaba un tercio de lo que recuperaba en v1 respecto a la vida de la unidad. Usa la escala de PV.
2. **Proporción 30/15 en vez de 30/10.** Con 30/10 la compañía hacía la mitad de daño relativo por golpe que en v1 (medido: lancero 0,29 de la vida del objetivo por golpe frente a 0,52; soldado 0,49 frente a 0,87) y los rivales, el mismo. Los rivales ya están en el suelo de atributos (1) y de fuerza de arma (0), así que no se podían debilitar más sin dejarlos con un solo golpe de vida. Con 30/15 y el daño mínimo en 0,34 la compañía recupera su pegada y el rival flojo sigue haciendo unos 5 PV.
3. **Sin VIT mínima, las compañías frágiles se hundían.** Al retirar `vitMin`, Los Cazadores ganaban el 0,7 % de las sendas y La Guardia el 13 % (150 sendas). En vez de una regla oculta solo para la compañía, las unidades con VIT 1 del catálogo llevan en La Senda un ajuste de unidad declarado (DEC-085), que vale igual cuando esa unidad es rival y se ve en su ficha. El mago se queda sin ajuste: con él El Círculo ganaba 20 puntos más que las demás en el modo clásico. El recorte de FUE del asesino de DEC-085 estaba medido con la fórmula de v1 y con v2 dejaba a Los Cazadores por debajo.
4. **Coste de los rivales.** El point-buy (DEC-038) valora el impacto base de un arma; al igualarlo, siete unidades rivales quedaban con un coste declarado inferior al mínimo y la senda no se podía crear. Su coste pasa a ser su mínimo con v2.

### A.3 Indicadores

Medición final: 1 000 sendas por jugador automático y compañía, ronda 3, semillas 1 a 1000, los dos modos; v1 con `PD_REGLAS=v1` y v2 con `PD_REGLAS=v2` y el refuerzo diario activo. Informes en `tests/results/senda-balance/ola2/` (`base-v1-r3-*` y `v2-r3-*`) y esta misma tabla en `tests/evidence/2026-12-08/TC-998/calibracion.md`.

#### Muerte permanente (modo principal; objetivos de DEC-082)

| N.º | Indicador | Objetivo | v1 | ¿v1? | v2 | ¿v2? |
|---|---|---|---|---|---|---|
| 1 | Sendas ganadas por «cauto» (media de las compañías) | 7,5–15 % | 10,3 % | cumple | 10,6 % | cumple |
| 2 | Sendas ganadas por «codicioso» (media de las compañías) | 7,5–17,5 % | 9,1 % | cumple | 9,3 % | cumple |
| 3 | Sendas ganadas por «aleatorio» (media de las compañías) | Menos del 1 % | 0 % | cumple | 0 % | cumple |
| 4 | Diferencia de sendas ganadas entre compañías iniciales («cauto») | 12 puntos como máximo | 9,2 puntos | cumple | 3,2 puntos | cumple |
| 5 | Batallas normales ganadas | 90–96 % | 86,7 % | no cumple | 88,4 % | no cumple |
| 6 | Élites ganadas / jefes de acto ganados / jefe final ganado | 80–90 % / 75–88 % / 45–65 % | 87,2 % / 82,1 % / 62 % | cumple | 85,5 % / 85,4 % / 47,4 % | cumple |
| 7 | Parada mediana de la derrota | Entre la 8 y la 13 | 8 | cumple | 9 | cumple |
| 8 | Muertes por senda ganada | 1–3 | 3,41 | no cumple | 2,64 | cumple |
| 9 | Sendas ganadas sin ninguna muerte (% de las ganadas) | 10–30 % | 3,2 % | no cumple | 8,8 % | no cumple |
| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 3–4 / 4–5 / 5–6 | 2,92 / 3,8 / 4,22 | no cumple | 2,69 / 3,7 / 4,04 | no cumple |
| 11 | Batallas con superioridad numérica rival | 35–55 % | 61,3 % | no cumple | 53,4 % | cumple |
| 12 | Coste rival entre coste desplegado | 0,55–0,75 | 1,18 | no cumple | 1,08 | no cumple |
| 13 | Duración de la batalla en UT (mediana; percentil 90) | 35–50; 80 como máximo | 60; 125 | no cumple | 55; 122 | no cumple |
| 14 | Tramos gastados por batalla ganada (mediana; percentil 90) | 3–5; 8 como máximo | 3; 7 | cumple | 3; 7 | cumple |
| 15 | Golpes por baja | 2,2 o más | 2,86 | cumple | 2,82 | cumple |
| 16 | Bajas de un solo golpe | 35 % como máximo | 27 % | cumple | 32,4 % | cumple |
| 17 | Gana quien causa la primera baja | 65 % como máximo | 84,9 % | no cumple | 87,2 % | no cumple |
| 18 | Bajas propias por batalla ganada (muertes, o caídas en el modo clásico) | 0,1–0,3 | 0,43 | no cumple | 0,33 | no cumple |
| 19 | Cicatrices por senda ganada | No aplica (solo por encuentros) | 0,04 | sin objetivo | 0,02 | sin objetivo |
| 20 | Unidades reclutadas por senda ganada | 1,5–3,5 | 2,71 | cumple | 2,05 | cumple |
| 21 | Batalla del primer ascenso (mediana, sendas que pasan el primer acto) | 3–4 | 3 | cumple | 3 | cumple |
| 22 | Ascensos en el primer acto (sendas que lo pasan) | 1,4–2,8 | 1,94 | cumple | 1,53 | cumple |
| 23 | Ascensos por senda ganada | 4,2–6,3 | 4,18 | no cumple | 4,7 | cumple |
| 24 | Rango medio final de las unidades titulares; sendas ganadas con héroe | 1,96–2,45; 7–21 % | 2,56; 23,7 % | no cumple | 2,67; 31,9 % | no cumple |
| 25 | Unidades desplegadas que no participan (informativo) | 10 % como máximo | 2,6 % | cumple | 4,2 % | cumple |
| 26 | Sendas ganadas con al menos 1 plaza comprada; con las 3 | 40–70 %; menos del 15 % | 77,6 %; 0 % | no cumple | 92,7 %; 0 % | no cumple |
| 27 | Diferencia de sendas ganadas entre «ancho» y «alto» | 10 puntos como máximo | 8 puntos | cumple | 11,3 puntos | no cumple |
| 28 | Provisiones sin gastar al final de una senda ganada | Menos de 40 | 134,22 | no cumple | 143,09 | no cumple |
| 29 | Provisiones gastadas en descansos (% del ingreso) | 10–20 % | 11,4 % | cumple | 11,2 % | cumple |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 2,5–3,5 días; 50–80 % | 3,14 días; 70,8 % | cumple | 2,96 días; 76,3 % | cumple |
| 31 | Batallas por luz: crepúsculo / día / noche | 35–55 % / 25–45 % / 10–25 % | 63,6 % / 28,3 % / 8,1 % | no cumple | 64,4 % / 26,9 % / 8,7 % | no cumple |
| 32 | Ventaja de luz en élites y jefes (duelo de luz); ventaja de las compañías crepusculares | 8–15 puntos; 4–8 puntos | 8,6 puntos; 3,1 puntos | no cumple | 8 puntos; 4,5 puntos | cumple |
| 33 | Efecto de cada ascensión sobre las sendas ganadas (de la 1 a la 7, frente a la anterior) | De −2 a −8 puntos cada una | 1 / -7 / -2,1 / -0,8 / -0,6 / 0 / 0,3 puntos | no cumple | 1,3 / -4,7 / -3,1 / -1,3 / -1,6 / -0,1 / -0,3 puntos | no cumple |
| 34 | Hito de Los Noctámbulos con «nocturno» (% de sus sendas ganadas) | 5–20 % | 16,4 % | cumple | 26,4 % | no cumple |
| 35 | Golpes por baja propia (mediana); bajas propias de un solo golpe | 2 o más; 35 % como máximo | 3; 20,6 % | cumple | 3; 20,9 % | cumple |

Cumplen: v1 18 de 35; v2 20 de 35. Cambian de resultado: 8 (no cumple → cumple); 11 (no cumple → cumple); 23 (no cumple → cumple); 27 (cumple → no cumple); 32 (no cumple → cumple); 34 (cumple → no cumple).

#### Modo clásico

| N.º | Indicador | Objetivo | v1 | ¿v1? | v2 | ¿v2? |
|---|---|---|---|---|---|---|
| 1 | Sendas ganadas por «cauto» (media de las compañías) | 20–35 % | 30,2 % | cumple | 23,6 % | cumple |
| 2 | Sendas ganadas por «codicioso» (media de las compañías) | 20–40 % | 19,9 % | no cumple | 17,5 % | no cumple |
| 3 | Sendas ganadas por «aleatorio» (media de las compañías) | Menos del 2 % | 0 % | cumple | 0 % | cumple |
| 4 | Diferencia de sendas ganadas entre compañías iniciales («cauto») | 12 puntos como máximo | 11,4 puntos | cumple | 7,1 puntos | cumple |
| 5 | Batallas normales ganadas | 90–96 % | 91,9 % | cumple | 92,4 % | cumple |
| 6 | Élites ganadas / jefes de acto ganados / jefe final ganado | 80–90 % / 75–88 % / 45–65 % | 86,5 % / 92,2 % / 75,5 % | no cumple | 85,7 % / 91,6 % / 58,5 % | no cumple |
| 7 | Parada mediana de la derrota | Entre la 8 y la 13 | 10 | cumple | 11 | cumple |
| 8 | Muertes por senda ganada | 0,3–1,0 | 0,02 | no cumple | 0,01 | no cumple |
| 9 | Sendas ganadas sin ninguna muerte (% de las ganadas) | 50–80 % | 97,6 % | no cumple | 98,7 % | no cumple |
| 10 | Unidades rivales por batalla, actos 1 / 2 / 3 | 3–4 / 4–5 / 5–6 | 2,91 / 3,78 / 4,16 | no cumple | 2,68 / 3,67 / 3,96 | no cumple |
| 11 | Batallas con superioridad numérica rival | 35–55 % | 58,1 % | no cumple | 50,8 % | cumple |
| 12 | Coste rival entre coste desplegado | 0,55–0,75 | 1,02 | no cumple | 0,95 | no cumple |
| 13 | Duración de la batalla en UT (mediana; percentil 90) | 35–50; 80 como máximo | 62; 124 | no cumple | 56; 120 | no cumple |
| 14 | Tramos gastados por batalla ganada (mediana; percentil 90) | 3–5; 8 como máximo | 4; 7 | cumple | 3; 7 | cumple |
| 15 | Golpes por baja | 2,2 o más | 2,78 | cumple | 2,75 | cumple |
| 16 | Bajas de un solo golpe | 35 % como máximo | 27,2 % | cumple | 32,6 % | cumple |
| 17 | Gana quien causa la primera baja | 65 % como máximo | 88,5 % | no cumple | 89,2 % | no cumple |
| 18 | Bajas propias por batalla ganada (muertes, o caídas en el modo clásico) | 0,6–1,2 | 0,54 | no cumple | 0,4 | no cumple |
| 19 | Cicatrices por senda ganada | 1–3 | 1,29 | cumple | 0,99 | no cumple |
| 20 | Unidades reclutadas por senda ganada | 0,5–2 | 0,55 | cumple | 0,55 | cumple |
| 21 | Batalla del primer ascenso (mediana, sendas que pasan el primer acto) | 3–4 | 3 | cumple | 3 | cumple |
| 22 | Ascensos en el primer acto (sendas que lo pasan) | 2–4 | 2,77 | cumple | 1,96 | no cumple |
| 23 | Ascensos por senda ganada | 6–9 | 5,35 | no cumple | 5,5 | no cumple |
| 24 | Rango medio final de las unidades titulares; sendas ganadas con héroe | 2,8–3,5; 10–30 % | 2,49; 38,6 % | no cumple | 2,53; 46,6 % | no cumple |
| 25 | Unidades desplegadas que no participan (informativo) | 10 % como máximo | 2,6 % | cumple | 4 % | cumple |
| 26 | Sendas ganadas con al menos 1 plaza comprada; con las 3 | 40–70 %; menos del 15 % | 77,8 %; 0 % | no cumple | 84,6 %; 0 % | no cumple |
| 27 | Diferencia de sendas ganadas entre «ancho» y «alto» | 10 puntos como máximo | 21 puntos | no cumple | 20,5 puntos | no cumple |
| 28 | Provisiones sin gastar al final de una senda ganada | Menos de 40 | 154,46 | no cumple | 164,09 | no cumple |
| 29 | Provisiones gastadas en descansos (% del ingreso) | 10–20 % | 17,3 % | cumple | 15,1 % | cumple |
| 30 | Días que dura una senda ganada; ganadas antes del plazo | 2,5–3,5 días; 50–70 % | 3,33 días; 58,5 % | cumple | 3,06 días; 71 % | no cumple |
| 31 | Batallas por luz: crepúsculo / día / noche | 35–55 % / 25–45 % / 10–25 % | 62,5 % / 25,7 % / 11,8 % | no cumple | 63,2 % / 24,6 % / 12,2 % | no cumple |
| 32 | Ventaja de luz en élites y jefes (duelo de luz); ventaja de las compañías crepusculares | 8–15 puntos; 4–8 puntos | 7 puntos; 4,5 puntos | no cumple | 7,1 puntos; 1,7 puntos | no cumple |
| 33 | Efecto de cada ascensión sobre las sendas ganadas (de la 1 a la 7, frente a la anterior) | De −2 a −8 puntos cada una | 0,5 / -10,9 / -3,3 / -4,2 / -5,6 / -1,7 / -1,6 puntos | no cumple | 2,4 / -8,8 / -1,8 / -3,7 / -5,9 / -1,6 / -0,2 puntos | no cumple |
| 34 | Hito de Los Noctámbulos con «nocturno» (% de sus sendas ganadas) | 5–20 % | 32,3 % | no cumple | 35,1 % | no cumple |
| 35 | Golpes por baja propia (mediana); bajas propias de un solo golpe | 2 o más; 35 % como máximo | 3; 24 % | cumple | 3; 23,8 % | cumple |

Cumplen: v1 16 de 35; v2 14 de 35. Cambian de resultado: 11 (no cumple → cumple); 19 (cumple → no cumple); 22 (cumple → no cumple); 30 (cumple → no cumple).

### A.4 Lectura y desviaciones

- **«Dos golpes o más por baja» se cumple en los dos modos:** 15 (2,82 y 2,75 golpes por baja), 16 (32,4 % y 32,6 % de bajas de un solo golpe, con el límite en 35 %) y 35 (mediana de 3 golpes por baja propia; 20,9 % y 23,8 % de un golpe). El 16 sube cinco puntos frente a v1: es el indicador con menos margen.
- **Muerte permanente (modo principal):** v2 cumple 20 de 35 y v1, 18. Entran en rango 8 (muertes por senda ganada), 11, 23 y 32. Todos los que v1 cumplía se siguen cumpliendo salvo dos: el 27 (diferencia entre «ancho» y «alto», 11,3 puntos con el límite en 10; v1, 8) y el 34 (hito de Los Noctámbulos, 26,4 % con el rango en 5–20 %; v1, 16,4 %).
- **Modo clásico:** v2 cumple 14 de 35 y v1, 16. Entra el 11; salen por poco el 19 (0,99 cicatrices por senda ganada, mínimo 1), el 22 (1,96 ascensos en el primer acto, mínimo 2) y el 30 (71 % de ganadas antes del plazo, máximo 70 %).
- **No se ha relajado ningún objetivo.** Desviaciones nuevas que quedan abiertas para Miki: 27 y 34 en muerte permanente; 19, 22 y 30 en clásico. El 34 tiene arreglo previsto en DEC-083 (subir el mínimo del hito, hoy 11 batallas) y el 22 del clásico choca con el 21 de muerte permanente: el umbral del rango 2 en 40 cumple el 22 del clásico y deja el primer ascenso en la batalla 2; en 45, al revés. Los puntos de experiencia van de 5 en 5, así que no hay valor intermedio.
- Las desviaciones que Miki aceptó en DEC-074 (5, 9, 10, 12, 13, 17, 18, 24, 26, 28, 31 y 33) siguen fuera de rango con valores parecidos; 13 y 18 mejoran algo (batallas de 55 UT de mediana frente a 60; 0,33 bajas propias por batalla ganada frente a 0,43).

### A.5 Riesgos abiertos

1. La calibración está hecha con jugadores automáticos; una persona explotará mejor el crítico condicional (enfocar al objetivo con estado, pegarse al soldado o al mago).
2. Solo está calibrado el paquete completo (las cuatro piezas). Apagar una pieza suelta funciona, pero La Senda queda sin calibrar.
3. El asesino tumba de un golpe a un soldado base (60 de daño contra 60 PV) en todos los modos; en línea y en práctica no hay indicadores que lo vigilen.
4. Los ajustes de unidad de La Senda (arquero, asesino y druida) hacen que esas unidades no tengan los mismos atributos que en los demás modos, como ya pasaba con el asesino (DEC-085).
5. El coste de point-buy (DEC-038) no valora el crítico condicional; los coeficientes se calibraron con la fórmula de v1. Afecta al coste mínimo de las unidades creadas por jugadores.
6. La marca del reto diario del día en que se cambie de conjunto puede venir de las otras reglas.
