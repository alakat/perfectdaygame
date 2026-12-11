---
id: DEC-094
type: decision
title: "Pantalla de título «mesa de guerra» con menú resumido de seis entradas"
status: vigente
tags: [decision, interfaz, portada, arte, cartucho, nivel-alta]
relations:
  traces_to: [ESP-011]
  implemented_by: [apps/client/src/ui/Portada.tsx, apps/client/src/ui/portadaMenu.ts]
  refines: [DEC-086, DEC-091]
  related: [DEC-087, DEC-089]
---

# DEC-094 — Pantalla de título «mesa de guerra» con menú resumido de seis entradas

```text
ID:            DEC-094
Fecha:         2026-12-08
Nivel:         alta
Título:        Pantalla de título «mesa de guerra» con menú resumido de seis entradas
Decisión:      La pantalla de título (componente Portada) sigue el mockup que eligió Miki,
               «Portada D: mesa de guerra — más oscuro»:
               1. Fondo: escena a pantalla completa `escena-titulo-mesa`. Es la del mockup
                  sin logotipo ni menú: mesa de guerra oscura con mapa de pergamino, las minis
                  de la compañía frente a los rivales, una luz fría lateral y la madera lisa a
                  la izquierda. Si falta, se pinta el respaldo de DEC-091.
               2. Logotipo: el PNG aprobado, vivo, sobre el estandarte vacío de arriba.
               3. Menú a la izquierda: una columna de placas azul marino con borde dorado,
                  en mayúsculas, con estas entradas: CONTINUAR, NUEVA SENDA, RETO DIARIO,
                  ESCARAMUZA, EN LÍNEA y OPCIONES. La entrada seleccionada lleva el borde más
                  brillante y una punta de flecha dorada. Se maneja con ratón y teclado.
                  - Escaramuza: abre un submenú con práctica contra la IA, hot-seat y puzles.
                  - Opciones: abre un submenú con tutorial y enciclopedia.
                  - Continuar: va deshabilitada si no hay senda guardada.
               4. Reto diario: abre una ventana del Cartucho con la ficha del reto (estado,
                  racha y «Jugar»), para no perderlos. En línea abre una ventana con cuenta y
                  lobby, que se reabre sola al volver del lobby o del editor. Esc o «Volver»
                  salen de los submenús.
               5. La escena se ancla a la izquierda y el logotipo va en coordenadas de la
                  imagen, para que siga al estandarte a cualquier tamaño. En pantallas
                  estrechas, el menú va centrado y la escena oscurecida.
               6. Fuera: el lema, la cinta «La Senda», los iconos del menú y las ventanas
                  laterales.
Razón:         Miki (2026-12-03): la portada «parece una web y vacía»; quería una pantalla
               inicial de videojuego. Aprobó el menú de seis entradas y, tras dos rondas de
               mockups (cinco ideas, luego tres variantes de A y de D), eligió la mesa de
               guerra oscura (2026-12-08).
               - Finalistas descartadas por ahora, que hay que proponerle si quiere cambiarla:
                 «A: diorama flotante — más oscuro» y «D: mesa de guerra — oscuro + manga».
               - Se usa un fondo sin texto en lugar del mockup tal cual porque el logotipo y
                 los rótulos tienen que ser vivos: accesibles, navegables y traducibles.
               - Tutorial y enciclopedia van en Opciones porque es lo más cercano a la ayuda
                 en un menú de consola. Esto no lo pidió Miki y queda pendiente de que lo
                 valide.
Trazabilidad:  Especificación: ESP-011 (se actualizará al validar la prueba)
               Casos: TC-910..916
               Código: apps/client/src/ui/Portada.tsx, ui/portadaMenu.ts, ui/App.tsx,
               ui/cartucho/Arte.tsx, ui/cartucho/cartucho-pantallas-c.css,
               art/arte-manifiesto.json, public/arte/titulo/escena-titulo-mesa.png
               (rama perfectday/exp-cartucho, commit ef80e14); okf/arte/assets/tools/promover.py
               (grupo titulo)
Relacionadas:  [[DEC-086]], [[DEC-087]], [[DEC-089]], [[DEC-091]]
Estado:        vigente en la rama experimental; pendiente de que Miki la valide jugando
```
