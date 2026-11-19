---
id: DEC-061
type: decision
title: "La Senda: aflicciones, maldiciones y malos encuentros con el riesgo a la vista"
status: borrador
tags: [decision, roguelite, diseno-de-juego, penalizaciones, nivel-alta]
relations:
  traces_to: [ESP-008, REQ-040]
  related: [DEC-055, DEC-056, DEC-060]
---

# DEC-061 — La Senda: aflicciones, maldiciones y malos encuentros con el riesgo a la vista

```text
ID:            DEC-061
Fecha:         2026-11-19
Nivel:         alta
Título:        La Senda: aflicciones, maldiciones y malos encuentros con el riesgo a la vista
Decisión:      Hay tres penalizaciones además de las cicatrices. Aflicción: temporal
               y de una unidad; dura un número de batallas ganadas por la compañía;
               máximo 2 por unidad. Maldición: reliquia maldita que afecta a toda la
               compañía hasta que se quita (20 provisiones, vencer a un jefe o un
               encuentro); máximo 2. Mal encuentro: encuentro no elegido que sale al
               marchar de noche (20 %) o al acampar al raso (25 %) y que siempre deja
               escoger entre dos males. Las reliquias pasan a tener tres clases:
               reliquia, pacto (ventaja con contrapartida, aceptado a sabiendas) y
               maldición. Límites: la probabilidad se muestra antes de decidir; como
               máximo 2 malos encuentros no elegidos por acto; ninguna penalización
               mata, deja cicatriz ni baja un atributo de 1; todas se pueden quitar.
Razón:         Miki pidió eventos malos: penalizaciones a una unidad y reliquias
               negativas. Separar lo temporal de una unidad (aflicción) de lo
               permanente (cicatriz, DEC-056) y de lo que afecta a todos (maldición)
               da tres palancas distintas y legibles. Atar los malos encuentros a la
               noche y al raso convierte la mala suerte en un riesgo que el jugador
               elige correr, y los límites evitan que una racha decida la senda.
               Descartado: eventos malos sin opción (frustran), penalizaciones
               permanentes al azar (ya existen las cicatrices, con causa clara) y
               maldiciones sin forma de quitarlas.
Trazabilidad:  Especificación: ESP-008 §6.6, §6.7, §7.7 y §8.5
               Requisitos/HU: REQ-040
               Código: packages/senda (previsto), packages/content/data/senda.json (previsto)
Relacionadas:  [[DEC-055]], [[DEC-056]], [[DEC-060]]
Estado:        propuesta (pendiente de revisión de Miki)
```
