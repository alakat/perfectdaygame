---
id: DEC-042
type: decision
title: "Tablero con vida: zona de peligro, golpes que se sienten y sonido procedural"
status: vigente
tags: [decision, cliente, tablero, sonido, nivel-media]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/src/game/threat.ts, apps/client/src/game/feedback.ts, apps/client/src/audio/recipes.ts, apps/client/src/audio/soundMap.ts, apps/client/src/audio/player.ts, apps/client/src/board/Board.ts, apps/client/src/ui/BoardView.tsx, apps/client/src/ui/MatchScreen.tsx, apps/client/src/ui/ola1-tablero.css]
  related: [DEC-020, DEC-030, DEC-039, DEC-009, DEC-014]
---

# DEC-042 — Tablero con vida

```text
ID:            DEC-042
Fecha:         2026-11-18
Nivel:         media
Título:        Tablero con vida: zona de peligro, golpes que se sienten y sonido procedural
Decisión:      (1) Zona de peligro: conmutador en la pantalla de partida (botón
               y tecla «P») que resalta las casillas que las unidades enemigas
               pueden atacar con sus armas y hechizos de daño, en dos
               intensidades: «alcance ahora» (desde su posición actual) y
               «alcance tras mover» (si antes se mueven). Se calcula en el
               cliente con una función pura (threat.ts) que reutiliza
               shapeCells y movementReach de rules-core; no viaja por la red
               ni cambia el protocolo. Cuenta armas, hechizos que quitan PV y
               estados con daño periódico; no cuenta curación ni estados sin
               daño (parálisis). Es informativa: no tiene en cuenta PM, UT ni
               si el enemigo ya movió. En hot-seat el enemigo es el bando
               contrario al de la unidad activa.
               (2) Golpes que se sienten: número flotante sobre la unidad
               (daño, «Fallo», crítico destacado, curación en verde), destello
               de la unidad golpeada y sacudida ligera de cámara en crítico y
               muerte. Los dirige una función pura (feedback.ts) a partir de
               los eventos de dominio que ya reproduce el tablero. Duran lo
               que marque la velocidad de animación; con anim=0 no se muestra
               ni se espera nada. Con prefers-reduced-motion no hay sacudida
               y el número no se desplaza (solo se desvanece).
               (3) Sonido procedural con WebAudio, sin ficheros de audio:
               recetas en datos (osciladores, ruido y envolventes) para
               golpe, fallo, crítico, hechizo, curación, paso, muerte, tu
               turno, victoria y derrota; mapeo evento → sonido como función
               pura. Botón de silencio con la preferencia en localStorage
               (clave pd.sonido). El AudioContext solo se crea tras un gesto
               del usuario; sin WebAudio, sin almacenamiento o bajo
               automatización (navigator.webdriver) no suena ni falla.
Razón:         La partida funcionaba pero era muda y plana: no avisaba del
               peligro ni celebraba los golpes (iteración «Ola 1», carril A).
               La zona de peligro es lo que todo jugador de tácticos espera y
               sale gratis del núcleo de reglas compartido (DEC-009, DEC-030):
               sin línea de visión (DEC-014) el alcance es la forma del arma.
               Sonido por código por la misma razón que los sprites (DEC-039):
               no hay carril de arte ni de audio, y unas recetas en datos se
               sustituyen sin tocar el resto cuando lo haya. Vista 2D (DEC-020):
               todo se dibuja como capas del tablero Phaser. Descartado:
               calcular la zona en el servidor (no es regla, es ayuda visual),
               ficheros de audio o una biblioteca de sonido (peso y licencias
               para diez efectos), y animar con anim=0 (rompería los E2E, que
               dependen de que sin animación no haya esperas).
Trazabilidad:  Especificación: okf/plan/ESP-007 (roadmap de la Ola 1)
               Requisitos/HU: HU-033
               Código: apps/client/src/game/threat.ts, game/feedback.ts,
               apps/client/src/audio/ (recipes.ts, soundMap.ts, player.ts),
               apps/client/src/board/Board.ts, ui/BoardView.tsx,
               ui/MatchScreen.tsx, ui/ola1-tablero.css, main.tsx
               Tests: TC-350..TC-359
Relacionadas:  [[DEC-020]], [[DEC-030]], [[DEC-039]], [[DEC-009]], [[DEC-014]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
