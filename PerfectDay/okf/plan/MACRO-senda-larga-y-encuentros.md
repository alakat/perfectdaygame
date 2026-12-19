---
id: MACRO-SENDA-LARGA
type: doc
title: Macrotareas de La Senda — actos tres veces más largos y base de encuentros
status: vigente
tags: [senda, plan, encuentros, balance]
relations:
  traces_to: [DEC-118, DEC-130, DEC-132, DEC-134]
  related: [DEC-065, DEC-068, DEC-072, DEC-074, DEC-083, PEND-EXP-CARTUCHO]
---

# Macrotareas de La Senda: actos tres veces más largos y base de encuentros

Pedidas por Miki el 2026-12-10 («las sendas son pequeñas, cada acto 4 combates, es poco»). Se adelantan a la ola 4b.

## MACRO-01 — Triplicar el tamaño de un acto

```text
ID:           MACRO-01
Título:       Actos tres veces más largos, con menos curación y más encuentros
Descripción:  Cada acto pasa de 4 etapas (más el jefe) a 12. Las curaciones bajan
              a una por acto (dos como máximo) y los encuentros pasan a ser mucho
              más frecuentes.
Criterios:    - senda.json: actos[].etapas = 12 en los tres actos (hoy 4).
              - Curaciones: como máximo 2 por acto (objetivo 1); el generador lo
                garantiza, no la suerte.
              - Encuentros: al menos el doble de frecuentes que hoy (peso de
                encrucijada 18 → ~35; malos encuentros por acto 2 → 4-6).
              - Reloj (plazo 140 tramos, marchas), escalado de rivales por parada
                (presupuestoPorParada 3,4), economía, umbrales de experiencia y
                puntuación reajustados para que la senda siga siendo ganable.
              - Recalibración completa con el simulador (todos los indicadores
                de ESP-010, incluidos el 27 y el 34) con las reglas v2.
              - Una senda guardada con actos cortos no se corrompe al cargarla.
Dependencias: MACRO-02 (para que haya encuentros suficientes sin repetir).
```

Impacto conocido:

- **Reloj** (DEC-065): el plazo y la vigilia están pensados para unas 15 paradas. Hay que triplicarlos o rehacer los tramos.
- **Escalado** (DEC-072): +3,4 de presupuesto por parada durante 36 paradas daría rivales desmesurados al final. Hay que repensar la curva, por ejemplo por acto y no por parada.
- **Experiencia** (DEC-066): con el triple de batallas, los umbrales de rango se alcanzan mucho antes.
- **Plantillas y asaltos** (DEC-068, DEC-083) y **calibración** (DEC-074): todos los indicadores dejan de valer y hay que medirlos de nuevo.

Pregunta abierta para Miki: qué cuenta como «curación».

- Hoy cura la parada de campamento, el botín «Vendas», la cura del mercado, los encuentros que curan y los descansos («alto» y «acampar»), que se pueden hacer en cualquier punto del mapa pagando tiempo y provisiones.
- Propuesta: el límite de 1 (máximo 2) por acto se aplica a las **paradas de campamento** y al botín «Vendas». Los descansos siguen existiendo, pero curan menos. Los encuentros curan poco y solo los positivos o grises.

## MACRO-02 — Base de 30 encrucijadas y 15 encuentros

Reescrita el 2026-12-10 tras la corrección de Miki ([[DEC-130]], que sustituye a DEC-119): la versión anterior mezclaba los dos tipos de evento de la senda en una sola base.

```text
ID:           MACRO-02
Título:       Base de encrucijadas y de encuentros con decisión, arte y tono
Descripción:  Dos bases de eventos de la senda, diseñadas y pulidas en una web
              compartida antes de pasar a senda.json: 30 encrucijadas (decisión
              importante, vista propia) y 15 encuentros (castigo nocturno, widget
              emergente).
Criterios:    - Encrucijadas: 30, todas con decisión de 2-3 opciones; tono 20 %
                negativas (ninguna opción da), 20 % positivas (ninguna quita) y
                60 % grises (cada opción da y quita): 6, 6 y 18.
              - Encuentros: 15, con decisión pequeña o sin decisión; tono 70 %
                negativos, 25 % grises y 5 % positivos: 10, 4 y 1. Momento:
                marcha nocturna o acampada al raso.
              - Cada evento tiene nombre, texto, arte y opciones con «gana» y
                «pierde» explícitos y sus efectos en datos.
              - Curación: como máximo un 20 % de vida y nunca en eventos negativos.
              - Diseño en la web «Eventos de La Senda»; solo pasan a senda.json
                los aprobados por Miki, que también propone ideas en la web.
              - Arte distinto por tipo, en el estilo del Cartucho isométrico:
                lámina de vista completa para la encrucijada, viñeta de widget
                para el encuentro (DEC-089).
              - La encrucijada se juega en una vista propia; el encuentro, en un
                widget emergente. Ambos muestran lo que se gana y se pierde.
              - Un evento no se repite dentro de la misma senda mientras queden
                otros de su tipo sin salir.
Dependencias: Weak: MACRO-01.
```

Estado (2026-12-10):

- Web de diseño: https://claude.ai/artifact/JDy5Y7GVy7GFPkbKQWqWpE. Base de datos `encuentros/<id>` (campo `tipo`: `encrucijada` o `encuentro`) y `propuestas/<id>` (ideas de Miki).
- Los 7 `malosEncuentros` de `senda.json` entran como borradores de encuentro. Las 12 entradas de `encuentros` de `senda.json` (que son encrucijadas) quedan sustituidas por la base nueva salvo que Miki rescate alguna.
- Efectos nuevos que pide el borrador (pendientes de aprobación): `expulsar` (una unidad elegida abandona la compañía), en la encrucijada «El desertor de los vuestros».

Estado (2026-12-16), tras las instrucciones de Miki para rehacer las 45 fichas:

- Las 45 fichas del 2026-12-10 eran borradores y se han rehecho enteras con las reglas de [[ESP-014]] ([[DEC-132]], [[DEC-133]], [[DEC-134]]) y el trasfondo de Prelude ([[DEC-131]], [[LORE-001]]). Respaldo de las anteriores: `okf/plan/senda/eventos/respaldo-web-2026-12-13.json`.
- Cambios sobre los criterios de arriba: todo encuentro lleva tirada y puede no tener elección (se presenta ya resuelto); las probabilidades no se enseñan; la encrucijada puede tener coste y cada opción apunta a un recurso; las reliquias se tocan según su Tier.
- Fichas nuevas en `okf/plan/senda/eventos/` (`encuentros.json` y `encrucijadas-1..3.json`) y en la web, con descripción, trasfondo, impacto, costes, tiradas, estilo visual e imagen generada con ChatGPT.
- Efectos nuevos que piden las fichas: los de [[ESP-014]] §5.

## Orden propuesto

1. Miki revisa y aprueba los encuentros en la web; se responde la pregunta de las curaciones.
2. Láminas de los encuentros aprobados.
3. MACRO-01 en una rama nueva desde `exp-cartucho`: el generador, el reloj, el escalado y el límite de curaciones, y después la recalibración con el simulador.
4. Integrar los encuentros aprobados en `senda.json` con su interfaz (lámina, gana y pierde).
