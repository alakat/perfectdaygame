---
id: DEC-052
type: decision
title: "Tutorial jugable: lecciones como datos sobre el motor real"
status: vigente
tags: [decision, cliente, tutorial, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/src/game/tutorial.ts, apps/client/src/game/learn.ts, apps/client/src/game/setup.ts, apps/client/src/ui/Tutorial.tsx, apps/client/src/ui/App.tsx, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/BoardView.tsx, apps/client/src/board/Board.ts]
  related: [DEC-005, DEC-006, DEC-007, DEC-009, DEC-043, DEC-048, DEC-050, DEC-051]
---

# DEC-052 — Tutorial jugable: lecciones como datos sobre el motor real

```text
ID:            DEC-052
Fecha:         2026-11-18
Nivel:         media
Título:        Tutorial jugable: lecciones como datos sobre el motor real
Decisión:      (1) El tutorial es un modo LOCAL (modo «tutorial», LocalConnection, rival IA)
               accesible desde la portada (botón «Tutorial jugable», que abre el menú de
               lecciones) y por URL (?modo=tutorial&leccion=N). ?modo=tutorial sin lección
               abre el menú; una lección desconocida abre el menú con un aviso (no se
               juega otra cosa en su lugar).
               (2) Cada lección es DATOS (game/tutorial.ts): título, texto, mapa, semilla,
               ejércitos mínimos con posición y atributos fijos (no dependen de las tiradas
               de rango) y una lista de pasos. Cada paso tiene título, texto y una
               condición de avance declarativa sobre un evento de dominio (DEC-009): tipo
               de evento, bando de la unidad que lo protagoniza y, para el fin de
               activación, mínimo y máximo de UT gastadas.
               (3) El motor de pasos (tutorialProgress) es una función pura del registro de
               eventos de la partida: recorre los eventos en orden y cada paso se cumple
               con el primer evento posterior al paso anterior que cumple su condición. No
               guarda estado propio y no bloquea al jugador: hacer otra cosa es legal,
               simplemente no avanza. Las intenciones rechazadas no generan eventos y por
               tanto tampoco avanzan.
               (4) La guía es un panel de la columna lateral de la partida (MatchScreen
               recibe un hueco «guide»); no cambia las reglas ni la interfaz de juego. Al
               completar la lección ofrece la siguiente y salir.
               (5) Lecciones implementadas (las cinco del roadmap): 1 «Mover y atacar»;
               2 «El tiempo es la moneda»; 3 «La línea de tiempo» (la fila fantasma de la
               pila, DEC-048: esperar ≤ 4 UT, actuar ≥ 8 UT, el rival se adelanta y se
               recupera el mando); 4 «Apoyos» (Lancero y Soldado: entrar en el aura de
               «Tormenta de espadas» y atacar con ATQ efectivo +2); 5 «Hechizos» (proyectil
               del Mago y cura del Curandero, coste en PM y probabilidad de fallo en el
               pronóstico; el paso acepta hechizo lanzado o fallido porque los PM se gastan
               igual). Las 3 a 5 se añadieron en el carril G como datos, sin tocar el
               recorrido del motor de pasos.
               (5b) Carril G: la condición de avance admite además, siempre declarativa:
               varios tipos de evento; la unidad del catálogo protagonista («unidad»);
               casillas de destino de un movimiento («destino»); y mínimos de atributos
               efectivos del atacante («atacanteMin», que ya incluyen los apoyos, DEC-007).
               (5c) Carril G: casillas objetivo en el tablero. Un paso puede declarar
               «casillas» fijas y «resaltaUnidades» (unidades del catálogo cuya posición
               actual se señala). guideCells() las calcula con el mismo motor de pasos;
               MatchScreen las pasa al tablero (BoardView, prop opcional guideCells) que
               dibuja un marco en una capa propia: pulsante, salvo sin animaciones o con
               prefers-reduced-motion (fijo; mientras late, el bucle de render no se
               duerme). El tablero expone data-guia-celdas para los E2E. Fuera del
               tutorial la lista es vacía y el tablero no cambia.
               (5d) Carril G: al completar la última lección, el panel muestra «Tutorial
               completado» con enlaces a Puzles tácticos (?modo=puzle, DEC-050) y al Reto
               diario (?modo=reto, DEC-043).
               (6) Las lecciones completadas se guardan en localStorage (clave
               perfectday.tutorial.v1) con try/catch: sin almacenamiento la lección se
               juega igual y el panel avisa de que no se guardó.
Razón:         O2-1: quien llega nuevo hoy tiene que leer fichas. Lecciones como datos
               (DEC-005) permiten añadir las que faltan sin tocar el motor de pasos, y
               condicionar el avance a eventos de dominio hace que la guía se apoye en lo
               mismo que el registro y la repetición, sin lógica de reglas duplicada.
               Descartado: un guion que bloquee todo salvo la acción pedida (exige tocar
               el panel de acciones y el tablero, que son de otros carriles, y enseña
               menos que dejar equivocarse); condiciones como funciones en código (dejan de
               ser datos y no se pueden validar ni editar fuera del código); resaltar una
               casilla concreta en el tablero quedó fuera del carril F (no podía tocar
               board/) y se incorporó en el carril G como capa aditiva (5c). En la lección
               4 se descartó exigir el acierto del ataque o del hechizo (depende de las
               tiradas y bloquearía la lección): se exige la condición que se enseña (estar
               en el aura, lanzar el hechizo), no el resultado del dado.
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-1)
               Código: apps/client/src/game/tutorial.ts, learn.ts, setup.ts (modo
               «tutorial»), apps/client/src/ui/Tutorial.tsx, App.tsx, MatchScreen.tsx
               (hueco «guide» y casillas de guía), BoardView.tsx, board/Board.ts (capa
               de guía), ola2-aprender.css
               Tests: TC-405 a TC-409; carril G: TC-410 a TC-418
Relacionadas:  [[DEC-005]], [[DEC-006]], [[DEC-007]], [[DEC-009]], [[DEC-043]], [[DEC-048]], [[DEC-050]], [[DEC-051]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
