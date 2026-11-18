---
id: DEC-049
type: decision
title: "Deshacer el movimiento: fuera de esta iteración"
status: sustituida
tags: [decision, cliente, movimiento, nivel-media]
relations:
  traces_to: [ESP-007, HU-033]
  related: [DEC-003, DEC-009, DEC-015, DEC-030, DEC-048, DEC-053]
---

# DEC-049 — Deshacer el movimiento: fuera de esta iteración

```text
ID:            DEC-049
Fecha:         2026-11-18
Nivel:         media
Título:        Deshacer el movimiento: fuera de esta iteración
Decisión:      No se implementa «Deshacer» el movimiento (ESP-007 O2-4) en
               esta iteración. No hay código a medias. Cuando se haga, será
               como «movimiento en borrador» solo en el cliente: el clic en
               una casilla alcanzable no envía la intención Move; el cliente
               guarda el destino, muestra la unidad allí y un botón
               «Deshacer» (data-testid="deshacer"); Move se envía justo antes
               de la siguiente acción (atacar, lanzar, esperar, terminar,
               cargar). No se toca el protocolo ni el servidor.
Razón:         El servidor es autoritativo (DEC-003) y un Move aceptado no se
               revierte, así que la única vía es no enviarlo hasta confirmar.
               Eso no obliga a cambiar protocolo ni servidor, pero con la
               arquitectura actual del cliente no es limpio en el tiempo de
               esta iteración, por tres motivos: (1) el tablero Phaser y todos
               los paneles se alimentan solo de los eventos y estados que
               emite la conexión (GameConnection); un borrador exige un
               estado «proyectado» local (aplicar el UnitMoved de decide()
               sin enviarlo) y que tablero, resaltados, zona de peligro,
               barra de coste, pronóstico (DEC-048) y pila lo usen de forma
               coherente; (2) confirmar implica enviar dos intenciones
               seguidas (Move y la acción) y gestionar que el servidor
               rechace la primera o que llegue un evento ajeno entre ambas
               (en línea, reconexión, plazo de turno); hoy send() envía una
               intención y espera el estado; (3) cambia el contrato
               observable «un clic en casilla alcanzable = una intención
               enviada» del que dependen los E2E de F3 y de la Ola 1
               (TC-167, TC-352…), y la IA «juega por mí». Además un ataque de
               oportunidad o cualquier regla futura que reaccione al
               movimiento haría el borrador engañoso; hoy no existe, pero es
               una razón para decidirlo con calma. Alternativa menor
               descartada por ahora: un paso de confirmación opcional
               («¿mover aquí?») — añade un clic a cada movimiento y no
               permite ver el alcance de las armas desde el destino, que es
               lo que da valor a deshacer.
               Qué haría falta: una capa «estado proyectado» en MatchScreen
               (estado de la conexión + borrador), que Board acepte mostrar
               un estado sin reproducir eventos (showState ya existe), una
               cola de envío de dos pasos en el cliente con vuelta atrás si
               se rechaza el Move, y adaptar los E2E que cuentan intenciones
               (o dejar el borrador como preferencia desactivada por defecto).
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 2, O2-4)
               Requisitos/HU: HU-033
               Código: (ninguno)
Relacionadas:  [[DEC-003]], [[DEC-009]], [[DEC-015]], [[DEC-030]], [[DEC-048]]
Estado:        sustituida (por [[DEC-053]], que implementa el borrador)
```
