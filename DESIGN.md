# Contrato visual de Meeko UI

`@meekojs/ui` es la única fuente de diseño de las webs de Meeko: lo que les falte se añade aquí, nunca en la app.

**La dirección:** neutros fríos, líneas finas, texto compacto y casi ningún color. Lo que destaca es negro o blanco; con marca, lleva su color.

## Reglas

1. **Reutiliza.** Una pieza se hace sobre otra y sólo añade una clase que la modifica. Lo que se repite va en `styles/utilities/`, y se elige con un atributo (`data-variant`, `data-border`…).
2. **Una pieza nunca pinta su propia superficie.** El fondo, el texto y los estados salen de `variant`; la línea, de `border`; el color de cómo está algo, de `status`.
3. **Un color sólo se escribe en `styles/tokens/color.css`,** con `light-dark()`. No hay reglas por tema.
4. **El color significa algo.** Acción, estado o aviso. Si todo destaca, nada destaca.
5. **Nada salta.** Lo que carga ocupa ya el sitio de lo que llega, una foto que falla conserva el suyo, un error toma el lugar de la ayuda y una lista abierta no cambia de tamaño al buscar.
6. **La plataforma antes que JavaScript.** `<dialog>`, `popover`, `<details>` y los controles nativos funcionan antes de que cargue la página.

## Superficies

| `variant`  | Fondo                                         | Para qué                                            |
| ---------- | --------------------------------------------- | --------------------------------------------------- |
| `default`  | `--color-bg-level-1`                          | Lo que está sobre la página: cards, campos, modales |
| `page`     | `--color-bg-level-0`                          | Lo que es parte de la página: barras y laterales    |
| `ghost`    | Ninguno                                       | Botones de icono, enlaces de un menú                |
| `inverted` | El tema contrario, o `--color-primary` si hay | La acción principal, una por pantalla               |

Una card dentro de otra toma el fondo de la página, para que se distingan. Lo hace el CSS: no hay que pedirlo.

La elegida de varias lleva un fondo, que se desliza de una a otra (`data-marker`). En las pestañas que son las partes principales de una página o de una card, `border="bottom"` lo cambia por una línea: recta, sin radio, a lo largo del texto. Lo mismo en `UISegmentedControl` con las categorías que hay sobre una lista. El fondo queda para los grupos pequeños y para unas pestañas dentro de otras.

## Color

| Variable                                                               | Uso                                                                  |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `--color-bg-level-0`, `--color-bg-level-1`                             | La página y lo que está sobre ella                                   |
| `--color-text`, `--color-text-muted`                                   | El texto y lo secundario                                             |
| `--color-border`, `--color-border-strong`                              | Una línea; y la de un campo vacío, que es lo único que dice que está |
| `--color-danger`, `--color-warning`, `--color-success`, `--color-info` | Cómo está algo. Se leen como texto sobre los dos fondos              |
| `--color-series-1` a `--color-series-6`                                | Las series de una gráfica, en ese orden. No son colores de estado    |
| `--color-primary`                                                      | La marca. Opcional                                                   |
| `--color-selected`, `--color-on-selected`                              | El fondo y el texto de la elegida de varias. Opcionales              |
| `--color-nav-icon`                                                     | Los iconos de un menú. Opcional                                      |
| `--color-focus`                                                        | La línea del foco. Opcional                                          |
| `--color-overlay`                                                      | El fondo de lo que flota: un diálogo, un menú, un aviso. Opcional    |

De la marca salen `--color-on-primary` (blanco mientras se lea; si no, negro) y `--color-primary-text`, que la oscurece o la aclara sólo lo necesario para leerse. Cualquier color sirve. `data-brand` en un elemento da a esa parte de la página la suya: así lleva otro color un botón relleno, `<UIButton data-brand class="offer" variant="inverted">` con `.offer { --color-primary: #0f766e }`, y su texto, el puntero encima y pulsado salen solos. Uno sin fondo y con su línea es `variant="ghost"`.

Lo elegido es gris, también con marca: si todo fuera de su color, nada destacaría. Una app que quiera llevarla ahí lo dice en su hoja, y le vale para el menú, las pestañas, los segmentos y un botón pulsado a la vez:

```css
:root,
[data-brand],
[data-surface] {
	--color-selected: color-mix(in srgb, var(--color-primary-text) 14%, transparent);
	--color-nav-icon: var(--color-primary-text);
	--color-focus: var(--color-primary-text);
}
```

Con los tres selectores, una parte con su propia marca o su propio fondo (`UISurface`) la lleva en su tono; sólo con `:root`, heredaría el de la página. El texto se queda en `--color-text`: sobre ese fondo, el de la marca no llega a 4,5 con cualquier color. Las opcionales no tienen valor hasta que se lo das. Una fila elegida de una lista o de una tabla sigue en gris, porque lleva varios textos y estados encima, y lo que ya tiene color propio lo conserva. Con una línea en vez de fondo, la línea ya es de la marca.

`--color-overlay` separa lo que flota de una página muy oscura, o muy clara: lo llevan los diálogos, los popovers, los menús, los avisos y lo que hay en ellos, como un campo, y lo que está dentro de otra cosa toma un tono más cercano al de la página, más claro en claro y más oscuro en oscuro. La línea es un velo, así que ya sale de él. El texto es el mismo: dalo claro en claro y oscuro en oscuro, con `light-dark()`; en oscuro, más claro que `#1a1b1f`, el texto secundario deja de leerse con el puntero encima. Lo que lleva `variant="page"` o `inverted` sigue como estaba.

```css
:root {
	--color-overlay: light-dark(#ffffff, #191a1d);
}
```

`UISurface` da a una parte de la página un color de fondo, con `--color-surface`: un tono claro en claro y uno oscuro en oscuro, del mismo matiz. De él salen los dos fondos, el texto y el secundario, y los de estado y la marca se oscurecen o se aclaran hasta leerse. Con `accent`, un segundo color para un detalle, que ahí es `--color-accent` y también se lee en los dos temas. No fijes un fondo que sea igual en los dos temas: al cambiar de uno a otro, ahí no se vería nada.

El anillo de carga lleva la marca. Alrededor de lo que está relleno de ella deja un hueco de 2 px, o parecerían una sola forma; y un `UISpinner` dentro de un relleno toma el color de su texto.

`tests/contrast.test.ts` mide cada par en los dos temas, también con el puntero encima: 4,5 para un texto y 3 para una forma. Con `prefers-contrast: more`, las líneas y el texto secundario se refuerzan.

## Letra y medidas

- `--text-md` (14 px) en las piezas y `--text-lg` (15 px) en el texto de la página. Los títulos, `--text-page` y `--text-section`; una cifra sola, `--text-figure`.
- Donde se escribe, `--text-input`: 16 px en un teléfono, porque Safari amplía la página en un campo con letra menor.
- Lo que se pulsa mide `--size-control`: 32 px con ratón y 44 px con el dedo.
- Los radios, `--radius-md` para un control y `--radius-lg` para una card.
- Los números que cambian llevan `font-variant-numeric: tabular-nums`.

## Espacios

Todos son múltiplos de `--spacing` (0.25rem), y crecen con la letra de quien mira. Elige por lo que separa, no por lo que mide:

| Variable          | Separa                                                          | Mide                        |
| ----------------- | --------------------------------------------------------------- | --------------------------- |
| `--space-section` | Las partes de una página                                        | 40 px; 32 px en un teléfono |
| `--space-card`    | El borde de una card o de un diálogo de lo que tiene            | 20 px; 16 px en un teléfono |
| `--space-stack`   | Los bloques de una misma parte, uno sobre otro                  | 16 px                       |
| `--space-row`     | Cada fila de una lista de la siguiente, por encima y por debajo | 12 px                       |
| `--space-inline`  | Lo que va uno al lado de otro, como dos botones                 | 8 px                        |

Dentro de una card, `--card-inset` es el relleno que tiene alrededor: lo que va de borde a borde, como una foto o una franja, se sale justo eso, con `margin-inline: calc(-1 * var(--card-inset, 0px))`. Se lee y no se pone; para cambiarlo, `--card-padding`. Un `UIAccordionItem` sin aire a los lados es `--accordion-padding-inline: 0`.

Las piezas leen estas mismas: una app que cambia una, en `:root` o en una parte de la página, las cambia todas a la vez, y lo que escribe ella con su nombre va al mismo ritmo. `--card-padding` cambia una sola card, y ya lo traen puesto el menú lateral, un `UIAlert` y lo que flota: un popover, un menú. Para lo demás está la escala, `--space-1` a `--space-8` y `--space-10`, donde el número dice cuántas veces `--spacing`. Dentro de una pieza pequeña, como un botón, su hoja pone sus propias medidas.

## Lo que no cabe

- Lo que se desplaza de lado se difumina por donde sigue, con `data-fade`: cortado justo entre dos columnas o dos pestañas, parecería entero.
- En una tabla se quedan a la vista el nombre de la fila y sus acciones, mientras las demás columnas tengan sitio para leerse. No se convierte en tarjetas: se perdería comparar unas filas con otras.
- Sólo recibe el foco si hay algo que desplazar.
- Los enlaces de un `UINavbar` que no caben pasan todos al cajón: ni se cortan ni pisan las acciones.
- Cuando hay que ver todas las opciones a la vez, `UISegmentedControl` no las desliza: con `wrap` pasan a más líneas, y con `orientation="auto"`, a una columna donde no caben en fila.

## Movimiento

- Los estados cambian de color en 120 ms. Al pulsar, de golpe: un toque rápido acabaría antes de verse.
- Lo que se abre entra con opacidad y un desplazamiento pequeño, y sale más deprisa.
- Al cambiar de tema, el nuevo se abre en círculo desde su botón. La página entera es una sola imagen: mientras dura, ningún `view-transition-name` de la app cuenta.
- Con `prefers-reduced-motion: reduce` no se desplaza nada.

## Hojas y clases

- Una hoja por pieza en `styles/components/`, con el nombre de la pieza en camelCase. `styles/ui.css` las ordena.
- Cada clase empieza por `ui-` y es interna, salvo las de `scripts/generate/classes.ts`: esas las puede nombrar una app, y quitarlas o cambiarles el nombre pide una versión mayor. `ui-visually-hidden` también: es para los textos que sólo oye un lector de pantalla, en el HTML de la app. Los atributos `data-*` dicen el estado y la variante.
- Una variable que sólo usa su hoja empieza por `--_`.
- Todo va en una capa: `ui.reset`, `ui.tokens`, `ui.themes`, `ui.base`, `ui.components` o `ui.utilities`. Todas quedan por debajo de `components` y `utilities` de la app, y una regla suya sin capa gana siempre.
- Los selectores que una app puede querer cambiar van en `:where()`, sin especificidad.

`tests/classes.test.mjs` comprueba el prefijo, las capas y que toda clase que escribe una pieza existe en una hoja.
