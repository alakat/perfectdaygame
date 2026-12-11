/**
 * EXP-CARTUCHO — base visual común de la dirección de arte «Cartucho isométrico» (DEC-086, DEC-087).
 * Rama experimental perfectday/exp-cartucho: es el estilo por defecto de toda la aplicación (sin conmutador).
 *
 * Cómo usarla en una pantalla:
 *  - El tema se carga en `main.tsx` (`./ui/cartucho/cartucho.css`, el último CSS): fija los tokens `--c-*`,
 *    reescribe los `--pd-*` y `--fondo/--panel/--borde` antiguos con la paleta del cartucho, pone la fuente
 *    pixelada empaquetada (Pixelify Sans, `public/fonts`, OFL) en títulos, botones y etiquetas, y el fondo
 *    oscuro discreto en `body` (clase `.c-fondo` para cualquier otro contenedor).
 *  - Tokens: `--c-noche` (fondo), `--c-panel` / `--c-panel-2` (relleno de ventana), `--c-marino` /
 *    `--c-marino-claro` (marco), `--c-oro` / `--c-oro-claro` (esquinas, foco, selección), `--c-texto` /
 *    `--c-texto-2`, `--c-aliado` / `--c-rival`, `--c-pv`, `--c-pm`, `--c-mejora` / `--c-empeora`,
 *    `--c-fuente` (pixelada) y `--c-fuente-texto` (párrafos largos).
 *  - Clases sueltas (sin componente): `.c-ventana` (marco azul marino con esquinas doradas; añade
 *    `--oscura`, `--rival` o `--aviso`), `.c-boton` (+ `--principal`, `--peligro`, `--plano`), `.c-etiqueta`
 *    (pastilla de dato: icono + cifra), `.c-escenario` (contenedor `position: relative` para flotantes),
 *    `.c-fondo`, `.c-pixel` (`image-rendering: pixelated` para cualquier imagen o lienzo escalado).
 *  - Componentes:
 *      <Ventana titulo? acciones? variante? como?>          marco con pestaña de título
 *      <Flotante esquina="sup-izq|sup-der|inf-izq|inf-der|sup|inf" | x y>  ventana flotante en un `.c-escenario`
 *      <BotonCartucho icono? variante? coste?>              botón real con coste/precio a la derecha
 *      <Pestanas pestanas activa onCambiar etiqueta>        pestañas accesibles (flechas)
 *      <BarraTramos total actual color? llegada? etiqueta>  barra de tramos (la cifra, solo accesible)
 *      <SelloMuerte permanente compacto? testId?>           sello del modo de muerte permanente
 *      <SpriteUnidad unit unitId? size? resolucion? bando? apagado? espejo? etiqueta?>
 *                                                         sprite de cuerpo entero pixelado (DEC-087)
 *  - `Retrato` (ui/base) ya pinta `SpriteUnidad` por dentro: las pantallas que lo usan ganan el sprite pixelado.
 */
export { Ventana, Flotante, type VentanaProps, type FlotanteProps, type Esquina } from "./Ventana";
export {
  BotonCartucho,
  Pestanas,
  BarraTramos,
  SelloMuerte,
  type BotonCartuchoProps,
  type Pestana,
} from "./Piezas";
export { SpriteUnidad, sobresaleSprite, type SpriteUnidadProps } from "./SpriteUnidad";
