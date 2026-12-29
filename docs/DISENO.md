# Ciclina — Diseño

Boceto navegable: https://claude.ai/artifact/RLxaTC4LMet5TwjEUDdy71 (privado; si no lo puedes abrir, manda lo escrito aquí).

## Dirección

**«Papelería japonesa»:** papel cuadriculado lila, tarjetas tipo calcomanía con contorno y sombra plana, y una gata gris tranquila. Bonito y sereno, para una mujer adulta.

- Sí: contornos suaves, esquinas redondas, mucho aire, una sola acción principal por pantalla.
- No: rosa chicle, caritas en todo, diminutivos, confeti, degradados.

Referencias: un tablero de calcomanías kawaii (estilo) y la interfaz de Ovumcy (claridad). Son inspiración: no se copian sus dibujos ni su diseño.

## Color

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `bg` | `#F6F1FC` | `#1B1527` | Fondo |
| `surface` | `#FFFFFF` | `#272037` | Tarjetas |
| `ink` | `#33234F` | `#F2ECFC` | Texto |
| `muted` | `#66558A` | `#C0B3DB` | Texto secundario |
| `primary` | `#6445B0` | `#C6ADF7` | Acción principal |
| `on-primary` | `#FFFFFF` | `#23173B` | Texto sobre primario |
| `line` | `#8A6CC2` | `#A58BD8` | Contornos |
| `periodo` | `#F6A9BE` | `#8E3553` | Periodo |
| `periodo-soft` | `#FCE3EA` | `#4A2536` | Estimado (borde punteado) |
| `folicular` | `#CFE4FA` | `#274769` | |
| `fertil` | `#B4EAD7` | `#1F5646` | Con ícono de hoja |
| `ovulacion` | `#C9B3F2` | `#503B86` | Con ícono de flor |
| `lutea` | `#FFE6AE` | `#66501C` | |

Contraste calculado: texto sobre fondos y fases entre 6.5:1 y 15:1; secundario sobre fondo 5.8:1 (claro) y 9:1 (oscuro); contorno sobre tarjeta 4.2:1. Todos cumplen AA. El tema sigue al sistema, porque se usa de noche.

Estrés: `#C77700`, `#D9480F`, `#A61E4D` en claro y `#FFB84D`, `#FF8A5C`, `#FF8FB0` en oscuro, con tamaños 9, 12 y 15 px y su palabra al lado.

Variables listas en [`diseno/tokens.css`](diseno/tokens.css).

## Tipografía

**Zen Maru Gothic** (400, 500, 700), redondeada y legible, licencia OFL. Autoalojada (`@fontsource/zen-maru-gothic`): la app no pide nada a terceros. Cuerpo de 14–16 px; títulos 20–26 px.

## La gata

**Ciclina:** gata gris sentada, ojos cerrados y tranquilos, collar lila con una luna. Dibujo original en [`diseno/gata.svg`](diseno/gata.svg).

Aparece en: bienvenida, encabezado, avisos, estados vacíos y el ícono de la app (solo la gata, sin gotas: así es discreto). No opina, no regaña y no celebra.

## Voz

Español de México, de tú, adulta y cálida.

| En vez de | Escribe |
| --- | --- |
| Regla | Periodo |
| ¡Amiga, ya casi te baja! | Tu periodo está cerca |
| ¡Felicidades, hoy ovulas! | Ovulación estimada hoy |
| Olvidaste anotar | (nada) |
| Error al guardar | No pudimos guardar. Tus datos siguen en este teléfono |

## Componentes

- **Tarjeta:** `border: 2px solid line`, radio 20 px, sombra `0 4px 0`.
- **Botón principal:** 52 px de alto, radio 18 px.
- **Opciones:** botones con `aria-pressed`; la elegida cambia fondo y contorno.
- **Calendario:** celdas de 44×46 px, radio 14 px; ícono bajo el número; punto de estrés arriba a la derecha.
- **Íconos:** Phosphor (ya lo conoces de DepAdmin) más los de fase del boceto.

Movimiento de 150–250 ms, sin sonido, y nada cuando se pide reducir movimiento.

## Nombre

**Ciclina** (la favorita). Suena a nombre de gata y además es como se llaman en español las proteínas que regulan el ciclo celular.

Otras opciones para seguir pensando: **Selene**, **Nila**, **Lunina**, **Miluna**.

No se ha verificado disponibilidad de marca (revisar en el IMPI antes de abrir al público). En el código el nombre vive en una sola constante, `APP_NAME`.
