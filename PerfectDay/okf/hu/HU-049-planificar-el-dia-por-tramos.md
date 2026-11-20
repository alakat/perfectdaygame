---
id: HU-049
type: hu
title: "Planificar el día por tramos"
status: borrador
tags: [hu, unjugador, hito-S2, iteracion-2]
relations:
  traces_to: [REQ-076]
  depends_on: [HU-042]
  related: [HU-047, ESP-010, ESP-012]
---

# HU-049 — Planificar el día por tramos

```text
ID:           HU-049
Título:       Planificar el día por tramos
Actor:        Jugador
Acción:       consulta las franjas del día y los tramos de la franja actual y elige
              marchas, batallas y descansos sabiendo cuántos tramos gasta cada uno y
              con qué luz llegará
Beneficio:    entender el paso del tiempo de un vistazo y poder elegir la luz de
              cada batalla
Descripción:  La cabecera muestra el día, sus cuatro franjas (alba, día, ocaso y
              noche) con la actual destacada y los diez tramos de la franja actual,
              la bandera del plazo y la vela de la vigilia. Cada camino y cada
              descanso muestran los tramos que gastan y la franja en la que
              terminan. En batalla, un medidor enseña cómo las UT llenan el tramo en
              curso. No aparecen horas ni minutos en ninguna pantalla.
Escenario:    Ana está en el octavo tramo del ocaso con una compañía nocturna y
              quiere llegar a la siguiente batalla de noche.
Happy Path:   Ana ve que el camino corto gasta 2 tramos y la dejaría en el último
              tramo del ocaso, y que el largo gasta 4 y llega en el segundo tramo de
              la noche; elige el largo y llega con la luz que marcaba el mapa antes
              de salir.
Errores:      Si una batalla se alarga, el medidor del tramo lo enseña mientras
              ocurre y la pantalla posterior dice las UT, los tramos gastados y la
              franja resultante. Si la marcha empieza de noche, se avisa del riesgo
              de mal encuentro y se pide confirmar. Una senda guardada con el reloj
              antiguo no se abre: se borra y se avisa.
Criterios:    - Ninguna pantalla de la senda muestra horas ni minutos.
              - Cada camino muestra sus tramos y cada parada alcanzable la luz de
                llegada.
              - La luz de llegada que anuncia el mapa coincide con la de la batalla.
              - El medidor de la batalla indica las UT acumuladas del tramo y los
                tramos gastados.
              - La cabecera muestra los tramos que quedan hasta el plazo y los que
                lleva sin acampar.
Dependencias: Mandatory: HU-042
              Weak: HU-047
```

- **Hito:** S2 — La Senda v2 (fase R1 a R3 de [[ESP-012]])
- **Épica:** Un jugador e IA
- **Requisitos:** [[REQ-076]]
- **Casos de test:** TC-580..TC-829, escritos por los carriles de [[ESP-012]] §6.5
- **Relacionado:** [[HU-047]], [[ESP-010]], [[ESP-012]]
