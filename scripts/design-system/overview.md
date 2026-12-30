Neutros fríos, líneas finas, texto compacto y casi ningún color. Lo que destaca es negro o blanco; con marca, lleva su color.

Son los componentes, temas y tokens de Meeko (`@meekojs/ui` {version}). Es la única fuente de diseño de sus webs.

## Reglas

1. **`inverted` es la acción principal: una por pantalla.** Si hay dos, una de ellas no lo es. Las demás acciones van en `default`, y las de icono o de menú, en `ghost`.
2. **`danger` es para lo irreversible.** Relleno (`danger` + `inverted`) en el botón que ya lo hace; sin rellenar en el que antes pregunta. El texto dice lo que pasa: «Eliminar», no «Aceptar».
3. **No inventes componentes: si ya existe una pieza de Meeko UI, úsala.** Hay {count}, y están todas en la sección «Inventario de piezas». Lo que falte se añade al paquete, nunca en la app.
4. **Una pieza nunca pinta su propia superficie.** El fondo, el texto y los estados salen de `variant`; la línea, de `border`; el color de cómo está algo, de `status`.
5. **El color significa algo:** acción, estado o aviso. Si todo destaca, nada destaca. El texto siempre dice lo mismo que el color.
6. **Nada salta.** Lo que carga ocupa ya el sitio de lo que llega, y un error toma el lugar de la ayuda.
7. **La plataforma antes que JavaScript:** `<dialog>`, `popover`, `<details>` y los controles nativos.

## Superficies

| `variant`  | Fondo                                               | Para qué                                            |
| ---------- | --------------------------------------------------- | --------------------------------------------------- |
| `default`  | `color-bg-level-1`                                  | Lo que está sobre la página: cards, campos, modales |
| `page`     | `color-bg-level-0`                                  | Lo que es parte de la página: barras y laterales    |
| `ghost`    | Ninguno                                             | Botones de icono, enlaces de un menú                |
| `inverted` | El tema contrario, o `--color-primary` si hay marca | La acción principal, una por pantalla               |

`inverted` no tiene colores propios: el elemento cambia su `color-scheme` al contrario y los mismos tokens se invierten. Una card dentro de otra toma sola el fondo de la página.

## Color

- La página es `color-bg-level-0`, y lo que está sobre ella, `color-bg-level-1`. El texto va en `color-text` y lo secundario en `color-text-muted`.
- `color-danger`, `color-warning`, `color-success` y `color-info` dicen cómo está algo. Se leen como texto sobre los dos fondos.
- `color-series-1` a `color-series-6` son para las gráficas, en ese orden. No son colores de estado.
- La marca es opcional y es un solo color, `--color-primary`. De él salen `--color-on-primary` y `--color-primary-text`, calculados en CSS. Sin marca, lo que destaca es negro o blanco.
- Lo elegido (la página de un menú, una pestaña, un segmento) es gris, también con marca. Solo si el proyecto lo pide, `--color-selected`, `--color-nav-icon` y `--color-focus` le dan su color; el texto sigue en `color-text`.
- Nunca escribas un hex en una pantalla: usa el token.

## Letra

- Una familia, **Geist** variable (100 a 900). El código va en la fuente monoespaciada del sistema.
- `text-md` (14 px) en las piezas y `text-lg` (15 px) en el texto de la página.
- `text-page` para el título de una página y `text-section` para el de una sección, los dos a 600 y con -0.02em. `text-figure` para una cifra sola.
- Donde se escribe, `text-input`: 14 px con ratón y 16 px con el dedo, porque Safari amplía la página en un campo con letra menor.
- Pesos: 400 en el texto, 500 en botones, etiquetas y títulos de card, 600 en los títulos de página. Los números que cambian llevan `font-variant-numeric: tabular-nums`.

## Espacio y medidas

- Elige un espacio por lo que separa: `space-section` entre las partes de una página, `space-card` dentro de una card, `space-stack` entre los bloques de una parte, `space-row` en cada fila de una lista y `space-inline` entre lo que va uno al lado de otro. En un teléfono, los dos primeros bajan a 32 y 16 px.
- Para lo demás, la escala: `space-4` son cuatro veces `spacing` (4 px), 16 px.
- Lo que se pulsa mide `size-control`: 32 px con ratón y 44 px con el dedo. `size-control-small` (28 px) se dibuja menor, pero se pulsa en la misma zona.
- `radius-md` para un control, `radius-lg` para una card y `radius-full` para un círculo o una píldora.
- Solo lo que flota sin fondo oscuro lleva sombra, `shadow-floating`. Lo demás se separa con el fondo o con una línea.
- El contenido de una página mide como mucho `page-width`, con `page-side` a cada lado.

## Estados y movimiento

- El foco es una línea de 2 px de `color-text`, separada 2 px. Con el puntero encima, el fondo se mezcla con un 8 % del texto; al pulsar, con un 14 %.
- Los estados cambian de color en 120 ms y, al pulsar, de golpe. Lo que se abre entra con opacidad y un desplazamiento pequeño (150 ms).
- Con `prefers-reduced-motion: reduce` no se desplaza nada.
- Lo que no se puede usar baja a `opacity-disabled`.

## Voz

- Español claro y natural, de tú, en minúscula tras la primera palabra: «Nuevo proyecto», no «Nuevo Proyecto».
- Un botón dice lo que hace con un verbo: «Guardar», «Publicar», «Quitar la búsqueda».
- Un vacío dice qué falta y cómo empezar: «Todavía no hay proyectos».
- Un error dice qué pasó y qué hacer: «El pago se ha rechazado. Revisa la tarjeta e inténtalo otra vez.»
- Sin emojis ni signos de exclamación.

## Iconografía

- Los iconos son de **Lucide**, con `<UIIcon name="lucide:save" />` de `@meekojs/icon`: 16 px, trazo de 2 y el color del texto. Nada de emojis ni de otra colección.
- Un icono solo siempre lleva su nombre: `label` en un UIButton.
- El paquete no trae logotipo. El hexágono de los ejemplos es un icono de Lucide que ocupa su lugar.

## Cómo usarlo

- **En una app de Meeko:** las piezas se escriben como en los ejemplos de cada ficha (`.meeko`), sin importarlas. No son React ni Vue.
- **En un diseño o en HTML:** carga `project/components/bundle.css`, que ya trae los tokens de los dos temas, y la fuente Geist de `project/fonts/`. Copia el HTML de `project/components/<Pieza>/preview.html`, que es el que genera la pieza. Las clases y los atributos `data-variant`, `data-border`, `data-size` y `data-status` dan el aspecto.
- Pon el tema con `data-theme="light"` o `"dark"` en `<html>`.
- Una app solo puede nombrar las clases públicas de cada ficha. Las demás `ui-*` son internas y pueden cambiar.

## Límites

- Las vistas previas son el HTML que genera cada pieza, sin su JavaScript. Funciona lo nativo (abrir una lista o un modal, escribir, el foco), pero no ordenar una tabla, cambiar de pestaña ni elegir una opción.
- Aquí hay ficha de {cards} de las {count} piezas. De las demás está el resumen en el inventario.
- Origen: `meekojs/ui`, `main@{commit}`. Los colores de los componentes salen de `components/bundle.css`: cambiar un color solo en `tokens.json` no los cambia en las vistas previas.
