---
id: HU-052
type: hu
title: "Afrontar un encuentro desequilibrado"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-078, REQ-079]
  depends_on: [HU-043]
  related: [HU-047, HU-051, ESP-010, ESP-012]
---

# HU-052 — Afrontar un encuentro desequilibrado

```text
ID:           HU-052
Título:       Afrontar un encuentro desequilibrado
Actor:        Jugador
Acción:       consulta la plantilla del rival, sus unidades y sus asaltos antes de
              entrar, y libra una batalla en la que el rival le supera en número o
              en posición
Beneficio:    que cada batalla sea un problema distinto que se prepara, no un
              trámite
Descripción:  La pantalla previa muestra el nombre de la plantilla, las unidades
              rivales con su ficha, sus armas y apoyos, dónde despliegan, cuántos
              asaltos hay y la luz. Entre asaltos el jugador puede relevar unidades
              desde la reserva.
Escenario:    Ana se enfrenta a una «Retaguardia»: una patrulla de 4 y, después, una
              horda de 6.
Happy Path:   Ana vence el primer asalto con una caída, releva a la caída con una
              unidad de la reserva, vence el segundo y recibe experiencia,
              provisiones y botín una sola vez.
Errores:      Si pierde cualquier asalto, la senda termina. Si no tiene unidades en
              pie para un asalto, cuenta como derrota. Si cierra el navegador entre
              asaltos, al volver continúa en el mismo asalto.
Criterios:    - Antes de entrar se ven el número de unidades rivales y el de
                asaltos.
              - Se puede abrir la ficha de cada unidad rival, con sus armas y su
                apoyo.
              - Los PV y las caídas de ambos bandos se arrastran entre asaltos.
              - Las unidades caídas no se pueden volver a desplegar en la misma
                parada.
              - El botín se ofrece una vez, al terminar el último asalto.
Dependencias: Mandatory: HU-043
              Weak: HU-047, HU-051
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-078]], [[REQ-079]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-047]], [[HU-051]], [[ESP-010]], [[ESP-012]]
