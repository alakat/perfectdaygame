---
id: DEC-052
type: decision
title: "Tutorial jugable: lecciones como datos sobre el motor real"
status: borrador
tags: [decision, cliente, tutorial, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/src/game/tutorial.ts, apps/client/src/game/learn.ts, apps/client/src/game/setup.ts, apps/client/src/ui/Tutorial.tsx, apps/client/src/ui/App.tsx, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-005, DEC-006, DEC-009, DEC-043, DEC-051]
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
               (5) Lecciones implementadas: 1 «Mover y atacar» (mover, atacar, fin de la
               activación) y 2 «El tiempo es la moneda» (esperar cuesta pocas UT, mover
               cuesta más, y la pila de activación lo refleja). Las tres restantes del
               roadmap (línea de tiempo en detalle, apoyos, hechizos) quedan pendientes.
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
               casilla concreta en el tablero (requiere cambios en board/, fuera de este
               carril: la guía remite a las casillas que el juego ya resalta).
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-1)
               Código: apps/client/src/game/tutorial.ts, learn.ts, setup.ts (modo
               «tutorial»), apps/client/src/ui/Tutorial.tsx, App.tsx, MatchScreen.tsx
               (hueco «guide»), ola2-aprender.css
               Tests: TC-405, TC-406, TC-407, TC-408, TC-409
Relacionadas:  [[DEC-005]], [[DEC-006]], [[DEC-009]], [[DEC-043]], [[DEC-051]]
Estado:        propuesta (pendiente de revisión de Miki)
```
