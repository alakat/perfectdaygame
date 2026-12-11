---
id: DEC-048
type: decision
title: "Pronóstico de combate y línea de tiempo predictiva"
status: vigente
tags: [decision, cliente, combate, linea-de-tiempo, nivel-media]
relations:
  traces_to: [ESP-007, HU-033, HU-032, HU-034]
  implemented_by: [apps/client/src/game/forecast.ts, apps/client/src/ui/ForecastPanel.tsx, apps/client/src/ui/ActivationStack.tsx, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/BoardView.tsx, apps/client/src/board/Board.ts, apps/client/src/ui/ola2-pronostico.css]
  related: [DEC-003, DEC-006, DEC-008, DEC-009, DEC-015, DEC-018, DEC-030, DEC-042, DEC-049, DEC-053]
---

# DEC-048 — Pronóstico de combate y línea de tiempo predictiva

```text
ID:            DEC-048
Fecha:         2026-11-18
Nivel:         media
Título:        Pronóstico de combate y línea de tiempo predictiva
Decisión:      (1) Pronóstico de combate: con un arma o hechizo elegido, al
               señalar con el ratón una casilla objetivo (o, con un arma, sin
               señalar nada: el objetivo más cercano) un panel muestra antes
               de confirmar: probabilidad de acierto (que el efecto cambie
               los PV) y de crítico, daño esperado y rango mínimo–máximo,
               PV que le quedarían al objetivo y si muere («Muere seguro»,
               «Puede morir (p %)», «Sobrevive»), estados que recibiría, fallo
               del hechizo, otras unidades afectadas por el área, y si el
               objetivo contraataca, con qué arma y daño esperado. Un ataque
               preparado se anuncia como tal («se resolverá en UT N»).
               (2) El cálculo es una función pura del cliente (forecast.ts)
               que NO reimplementa fórmulas: resuelve la misma intención con
               decide() de rules-core sobre una malla estratificada de 20×20
               tiradas (generador guionizado de DEC-008) y resume los eventos.
               Cuatro resoluciones extra con las tiradas límite solo amplían
               el rango. Es determinista y no consume el generador de la
               partida ni viaja por la red.
               (3) Línea de tiempo predictiva: la pila de activación muestra
               una fila «fantasma» con el puesto que ocupará la unidad activa
               tras pagar el coste en UT de la acción previsualizada (la
               señalada o seleccionada en el panel de acciones: mover,
               esperar, terminar, cargar, arma o hechizo). Sale del mismo
               coste que la barra de coste (actionCost/castCost) y del orden
               total de la pila (UT, prioridad, secuencia). El pronóstico
               añade la frase «actuarás de nuevo en UT N (puesto K de M)»,
               donde K y M cuentan solo activaciones. Con «Mover» (que no
               cierra la activación) es el puesto si se terminara justo
               después. Si el objetivo puede morir, el puesto es el peor caso
               (una baja purga sus sucesos) y la frase lo avisa.
               (4) El tablero expone la casilla bajo el puntero (onCellHover,
               leído del DOM como el clic); no cambia el clic: confirmar
               sigue siendo un clic en el objetivo.
               (5) Pulido ([[DEC-053]]): el panel se superpone (capa sin
               altura) y la pila reserva el hueco de la fila fantasma, así
               que no desplazan los paneles de abajo; en táctil, el primer
               toque sobre un objetivo muestra el pronóstico y el segundo
               confirma.
Razón:         La mecánica diferencial del juego (cada acción cuesta UT y
               reordena la pila, DEC-006) no se veía antes de actuar: ESP-007
               O2-2 y O2-3 piden enseñarla en cada acción. Reutilizar decide()
               en vez de una fórmula propia garantiza por construcción que el
               pronóstico coincide con el motor (atributos efectivos, apoyos,
               estados, áreas, contraataque) y con lo que hará el servidor
               autoritativo (DEC-003, DEC-009, DEC-030); se comprueba contra
               3000 resoluciones reales con semillas distintas. Malla de 20
               por lado: exacta para umbrales de crítico/roce/fallo múltiplos
               de 0,05 (los del catálogo) y 400 resoluciones por señalado son
               baratas. Descartado: (a) integrar analíticamente las fórmulas
               (duplica reglas y se desincroniza con estados y áreas);
               (b) Monte Carlo con el generador real (no determinista para
               tests y «adivinaría» la tirada siguiente, rompiendo DEC-008);
               (c) calcularlo en el servidor (es ayuda visual, no regla, igual
               que la zona de peligro de DEC-042); (d) exigir un clic de
               confirmación aparte (cambia el flujo de HU-033; ver DEC-049).
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-2 y O2-3)
               Requisitos/HU: HU-033, HU-032, HU-034
               Código: apps/client/src/game/forecast.ts, ui/ForecastPanel.tsx,
               ui/ActivationStack.tsx, ui/MatchScreen.tsx, ui/BoardView.tsx,
               board/Board.ts, ui/ola2-pronostico.css, main.tsx
               Tests: TC-380..TC-386, TC-437, TC-438
Relacionadas:  [[DEC-003]], [[DEC-006]], [[DEC-008]], [[DEC-009]], [[DEC-015]],
               [[DEC-030]], [[DEC-042]], [[DEC-049]], [[DEC-053]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18); sustituida en parte por DEC-095 (2026-12-08)
```
