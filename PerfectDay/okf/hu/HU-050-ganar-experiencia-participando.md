---
id: HU-050
type: hu
title: "Ganar experiencia participando"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-077]
  depends_on: [HU-043]
  related: [HU-044, ESP-010, ESP-012]
---

# HU-050 — Ganar experiencia participando

```text
ID:           HU-050
Título:       Ganar experiencia participando
Actor:        Jugador
Acción:       gana una batalla y ve qué unidades reciben experiencia por haber
              participado
Beneficio:    que la experiencia premie a quien combate y que ascender sea un logro
Descripción:  Al ganar una batalla, cada unidad desplegada que ha atacado, lanzado
              un hechizo o recibido un ataque gana experiencia; la más valiosa gana
              un extra. Las que no participaron y las de la reserva no ganan nada.
              Al alcanzar el umbral de su rango, la unidad asciende.
Escenario:    Ana despliega soldado, lancero y curandero. El curandero no llega a
              actuar ni recibe golpes.
Happy Path:   El soldado (el más valioso) recibe 15 de experiencia y el lancero 10;
              el curandero recibe 0 con la nota «no llegó a combatir». En la tercera
              batalla el soldado alcanza 40 y asciende a rango 2.
Errores:      Si ninguna unidad alcanza un umbral no hay pantalla de ascenso. El
              botín «Experiencia» no deja elegir una unidad que no participó y
              explica por qué. Una unidad con Desánimo no gana experiencia y lo
              indica.
Criterios:    - Una unidad desplegada sin atacar, lanzar hechizo ni ser atacada
                recibe 0.
              - Una unidad de la reserva recibe 0.
              - Una unidad que cae habiendo participado recibe su experiencia.
              - La barra de experiencia muestra el valor actual y el umbral del
                siguiente rango.
              - La palabra «galón» no aparece en la interfaz.
Dependencias: Mandatory: HU-043
              Weak: HU-044
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-077]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-044]], [[ESP-010]], [[ESP-012]]
