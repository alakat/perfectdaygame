---
id: ANALISIS-FEEDBACK-DANO
type: doc
title: Análisis del feedback al jugador y de la previsibilidad del daño
status: borrador
tags: [analisis, feedback, combate, daño, senda, cartucho]
relations:
  related: [PEND-EXP-CARTUCHO, DEC-048, DEC-079, DEC-083, DEC-086]
---

# Análisis del feedback al jugador y de la previsibilidad del daño

Encargo de Miki (2026-12-08): antes de arreglar los pendientes, analizar el juego entero buscando mejoras de comprensión, sobre todo la previsibilidad del daño, con propuestas de fondo. Análisis de solo lectura (código y capturas); nada de esto está decidido. Las propuestas elegidas se registrarán como decisiones.

## 1. Daño: diagnóstico

Fórmula actual (`packages/rules-core/src/formulas.ts`):

```
impacto = max(0,1 ; base + 0,1·(ATQ − DEF) + suerte·(r1 − 0,5) − caída·distancia)
bruto   = max(mín ; coef·FUE + fuerza_arma − RES) − caída·distancia
mult    = crítico si r2 ≥ 0,9 ; roce si r2 ≤ 0,1 ; si no, 1
daño PV = redondeo(bruto × impacto × mult × 100)
```

| Golpe | Media | Típico (p10–p90) | Extremos | PV del objetivo | Mata de un golpe |
|---|---|---|---|---|---|
| Soldado con Espada → Soldado | 315 | 165–442 | 75–899 | 200 | 78 % |
| Goliat con Hacha → Soldado | 762 | 98–978 | 28–3913 | 200 | 90 % |
| Mago con Proyectil → Soldado | 270 | 149–389 | 121–419 | 200 | 74 % |
| Soldado con Espada → Escudero rival | 168 | 74–252 | 30–519 | 400 | 3 % |
| Morralla con Garrote → Lancero | 15 | 5–31 | 3–70 | 200 | 0 % |

Causas de reglas:

1. No existe el fallo: el «Acierto 100 %» es un dato muerto. La tirada es un multiplicador de ±50 %.
2. Varianza multiplicativa enorme (dos tiradas multiplicadas, crítico ×2 o ×4, roce ×0,5 o ×0,1).
3. Letalidad: el daño medio supera los PV máximos entre unidades base; la escala ×100 añade cifras de falsa precisión.
4. Los rivales de La Senda usan otra fórmula, oculta (impacto base 0,4 y mínimo 0,5), y la compañía tiene VIT mínima 2.
5. Muchas capas de modificadores sin origen visible: apoyos, estados, luz, reliquias, aflicciones y puntos de rango sorteados.
6. El ataque preparado se resuelve con los atributos del momento del impacto.

Causas de presentación:

1. No hay ninguna previsión del daño entrante ni de lo que hará el enemigo.
2. El pronóstico exige arma elegida, objetivo y alcance: no sirve para planificar el movimiento.
3. Las cifras de resumen engañan (media con extremos; ficha contra un rival tipo que no es el real).
4. El arma se describe por «fuerza», no por daño; no hay desglose; zona de peligro y línea de tiempo no llevan daño.

## 2. Daño: propuestas

| Id | Propuesta | Nivel | Esfuerzo | Riesgo y balance |
|---|---|---|---|---|
| D-1 | Daño sin tirada de impacto (`luck: 0`) | núcleo (datos) | S código, M calibración | la media rival baja ~30 %: recalibrar |
| D-2 | Crítico único o condicional y visible, sin roce | núcleo | M | baja el valor esperado; se compensa con fuerza |
| D-3 | Reescala (PV y daño de dos cifras) y fórmula única para jugador y rivales | núcleo | L | el más alto: recalibración completa, rompe guardados y tests con PV |
| D-4 | El núcleo expone la previsión (`previewStrike`: mínimo, típico, máximo, letalidad, contraataque y desglose con origen) | contrato | M | bajo; base de D-5 a D-8 |
| D-5 | Intención enemiga visible en la línea de tiempo (objetivo y daño) | contrato e interfaz | M-L | fiable solo con D-1; no aplica contra humanos |
| D-6 | Previsión sobre la barra de vida (tramo seguro, tramo posible, calavera si es letal) | interfaz | S-M | bajo; requiere D-4 |
| D-7 | Mapa de amenaza con daño y filtrado por UT | interfaz | M | ruido visual; requiere D-4 |
| D-8 | Desglose de modificadores y arma descrita por su daño; fuera «Acierto 100 %» | interfaz | S-M | bajo; requiere D-4 |
| D-9 | Rango sin azar: tabla fija de puntos por clase | núcleo | S-M | menos variedad; recalibración menor |

Paquete recomendado por el análisis: D-4 → D-1 con D-3 (una sola ronda de calibración) → D-6 con lo mínimo de D-8 → D-5. Segunda ola: D-2, D-7 y D-9.

Conflicto con decisiones vigentes: D-1, D-2, D-3 y D-4 cambian lo que fijan DEC-006, DEC-007, DEC-018, DEC-048, DEC-083 y DEC-085. Si se aprueban, hacen falta decisiones nuevas con `Sustituye a:`.

## 3. Feedback: hallazgos

| Id | Pantalla | Qué no se entiende | Impacto | Esfuerzo |
|---|---|---|---|---|
| A-01 | Combate, turno de la IA | Qué hizo el rival: actúa cada 600 ms sin esperar a la animación y no hay resumen | alto | M |
| A-02 | Combate, sincronía | Paneles y línea de tiempo cambian antes de que se vea el golpe | medio-alto | M |
| A-03 | La Senda, todas las fases | Qué cambió tras una acción; el resultado de una opción con azar no se enseña | alto | M |
| A-04 | Tras la batalla | Caídas, cicatrices y provisiones van en un desplegable cerrado; provisiones sin desglose | alto | S-M |
| A-05 | Combate en la senda | Bono de rapidez y botín nocturno existen y no se comunican | medio-alto | M |
| A-06 | Mapa, despliegue y combate | El modificador de batalla (Emboscada, Barro…) está escondido o no se enseña | alto | M |
| A-07 | Derrota | No se explica que perder (o empatar) acaba la senda, ni ante quién | medio-alto | S |
| A-08 | Combate, hechizos y estados | Aplicar o perder un estado no produce nada en el tablero; el registro no lo nombra | medio-alto | S-M |
| A-09 | Combate, zona de peligro | Enterrada en Ajustes; no dice quién amenaza ni cuándo | alto | M |
| A-10 | Ayuda | Regla falsa: «10 UT = 1 tramo» (son 15) y otros literales fijos | medio | S |
| A-11 | Tutorial e inicio de la senda | Vocabulario antiguo; faltan lecciones; la senda no se explica | medio-alto | L |
| A-12 | Terreno | No se dice qué hace cada terreno; el árbol parece obstáculo y es transitable | medio | S |
| A-13 | Menú de acciones | Esperar frente a Terminar; «¡A por ellos!» sin probabilidad ni premio | medio | S |
| A-14 | Textos de combate | Jerga interna: coordenadas, códigos de error, «bando A/B» | medio | S |
| A-15 | Participación | No se sabe qué cuenta como participar ni quién participa ya | medio | S-M |
| A-16 | Despliegue (modo clásico) | No se avisa de que una malherida con cicatrices llenas muere si cae | medio | S |
| A-17 | Mapa y marchas | No se anticipa vigilia, cierre de día ni ajustes de luz negativos | medio | M |
| A-18 | Día perfecto | No se ve el progreso fuera del parte de batalla | medio | S |
| A-19 | Asaltos y relevo | No se entiende que la parada sigue ni qué se arrastra | medio | S |
| A-20 | Fin de senda | La puntuación no se desglosa a la vista | medio-bajo | S |
| A-21 | Reto diario | No se explica cómo se puntúa | bajo-medio | S |
| A-22 | Enciclopedia | No cubre las reglas de la senda ni se abre desde ella | bajo-medio | M |
| A-23 | Puzles | No se dice por qué se falló (sin verificar a fondo) | bajo | S |

Patrones que conviene resolver una sola vez:

- **Parte generado de eventos**: resumen antes → después tras cada acción de la senda y tras el turno rival. Cubre A-01, A-03, A-04, A-19 y P-03.
- **Reproducción sincronizada**: el estado mostrado avanza con la animación y la IA espera al tablero. Cubre A-01, A-02, A-08 y P-11.
- **Popup de explicación único**, con textos generados de la configuración. Cubre P-07, P-09, A-10, A-12, A-13 y A-22.
- **Previsión desde el núcleo** para toda acción de la senda. Cubre A-05, A-06, A-16, A-17 y P-04.
- **Avisos anclados** al control que los provoca. Cubre P-10 y A-19.
- **Nada importante en un desplegable cerrado.** Cubre A-04, A-06 y A-17.
- **Vocabulario único**: nombres en vez de códigos y coordenadas. Cubre P-08 y A-14.

## 4. Sin verificar

- No se ha jugado ni ejecutado el simulador: las cifras de balance de D-1 y D-3 son estimaciones.
- No se ha comprobado que los perfiles de rival de La Senda sean deterministas (condición de D-5).
- A-23 y el ritmo real de la IA están deducidos del código.
