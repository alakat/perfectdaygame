---
id: DEC-043
type: decision
title: "Reto diario local con semilla de la fecha, puntuación y racha"
status: vigente
tags: [decision, cliente, reto-diario, nivel-media]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/src/game/dailyChallenge.ts, apps/client/src/game/setup.ts, apps/client/src/ui/RetoDiario.tsx, apps/client/src/ui/App.tsx, apps/client/src/ui/MatchScreen.tsx]
  related: [DEC-008, DEC-030, DEC-034, DEC-044, DEC-045]
---

# DEC-043 — Reto diario local con semilla de la fecha, puntuación y racha

```text
ID:            DEC-043
Fecha:         2026-11-18
Nivel:         media
Título:        Reto diario local con semilla de la fecha, puntuación y racha
Decisión:      (1) El reto diario es un modo LOCAL (modo «reto», LocalConnection) accesible
               desde la portada y por URL (?modo=reto y ?modo=reto&dia=AAAA-MM-DD). La
               fecha UTC es la semilla: el entero AAAAMMDD (2026-11-18 -> 20261118), que es
               también la semilla de la partida. Un generador puro (generateChallenge) saca
               de ella el mapa (entre los empaquetados, ordenados por id), el rival del día
               (DEC-045) y los dos ejércitos; el número del reto son los días desde el
               2026-11-18 (reto n.º 1).
               (2) Ejércitos: reglas fijas del reto (presupuesto 80, de 3 a 5 unidades, 1
               héroe como máximo, 2 por clase), generados con randomArmy/validateArmy del
               protocolo; de 8 candidatos por bando se queda el de mayor coste (los dos
               bandos rozan el presupuesto) y el del rival nunca tiene la misma composición
               que el del jugador. Despliegue automático (autoDeploy). El jugador es
               siempre el bando A.
               (3) Puntuación: victoria = 1000 + 150 x unidades propias en pie + 5 x max(0,
               100 - UT del reloj al terminar); derrota o empate = 50 x unidades rivales
               eliminadas (siempre menos que cualquier victoria).
               (4) Se puede reintentar. Mejor marca del día = intento de mayor puntuación.
               Racha = días consecutivos ganados: ganar un día por primera vez la alarga si
               el anterior día ganado fue la víspera (si no, vuelve a 1); perder un día aún
               no ganado la pone a 0; un día ya ganado no se pierde por reintentar. La
               racha vigente solo cuenta si el último día ganado es hoy o ayer. Apuntar un
               resultado es idempotente.
               (5) Marca y racha se guardan en localStorage (clave perfectday.reto.v1) con
               try/catch: sin almacenamiento el reto se juega igual y la pantalla de fin
               avisa de que no se guardó. Un día inválido en la URL (formato, fecha
               imposible o anterior al primer reto) juega el reto de hoy con un aviso.
               Texto para compartir sin emojis: «PerfectDay — Reto #N · Victoria en X UT ·
               a/b en pie · racha R», con botón de copiar.
Razón:         Dar un motivo para volver cada día sin servidor ni cuenta: mismo reto para
               todo el mundo, comparable de palabra con el texto para compartir. La semilla
               AAAAMMDD es legible y depurable; el PRNG del generador (mulberry32) es
               propio y no toca las tiradas de la partida, que siguen siendo del núcleo con
               su semilla (DEC-008).
               Descartado: marcador en el servidor (exige cuenta y validar la partida en el
               servidor; queda para una ola posterior, hoy la marca local es manipulable y
               se asume); un solo intento por día (frustra en un juego con azar; la mejor
               marca premia reintentar sin romper la racha); ejércitos espejo (menos
               variedad; el presupuesto común ya equilibra); usar la fecha local (dos
               jugadores en husos distintos no tendrían el mismo reto).
Trazabilidad:  Especificación: okf/plan/ESP-007 (Ola 1, carril B)
               Código: apps/client/src/game/dailyChallenge.ts, setup.ts (modo «reto»),
               apps/client/src/ui/RetoDiario.tsx, App.tsx, MatchScreen.tsx, ola1-reto.css
               Tests: TC-360, TC-361, TC-362, TC-365, TC-366, TC-367, TC-368
Relacionadas:  [[DEC-008]], [[DEC-030]], [[DEC-034]], [[DEC-044]], [[DEC-045]]
Estado:        vigente (incorporada al integrar la rama experimental, 2026-11-18)
```
