# Migración a CSS puro (3.0)

Propuesta del 2026-12-23, ya aplicada: cómo migrar una app está en [MIGRATION.md](../MIGRATION.md). Incidencia: [meekojs/meeko#796](https://github.com/meekojs/meeko/issues/796).

**Objetivo:** que `@meekojs/ui` pinte sus componentes con CSS propio, sin Tailwind, `tailwind-variants` ni Tailwind Merge. Cada cosa que se repite se escribe una vez, con un nombre que se deduce de una regla.

**Condición:** el aspecto no cambia. Un rediseño va después y en su propia PR; mezclarlos impediría saber si una diferencia es un fallo.

## De dónde partimos

| Medida                                                             | Valor                                              |
| ------------------------------------------------------------------ | -------------------------------------------------- |
| Carpetas de componentes, sin contar `internal`                     | 110                                                |
| Archivos `theme.ts` de componentes                                 | 118, con unas 8.100 líneas                         |
| Clases distintas en recetas y plantillas (recuento aproximado)     | unas 2.800                                         |
| Componentes que importan el anillo de foco (`theme/base/focus.ts`) | 47 archivos                                        |
| Recetas que usan el catálogo `variant`, `color`, `size`, `radius`  | 18                                                 |
| Utilidades de UI (`bg-ui-*`, `text-tone-*`…) en diegootayza.com    | unas 1.400, y un archivo que importa siete recetas |

El piloto de `UICard` (rama `chore/piloto-css-uicard`) dio 641 bytes de HTML por card en vez de 1.977 y la mitad de tiempo de render, con el mismo aspecto en 150 de 154 casos. El CSS no bajó: repetía dentro de la card los radios, las sombras y los tratamientos que otros componentes también usan. Este plan los saca a clases compartidas.

## Decisiones

### 1. El CSS de un componente va en `style.css`, junto a su `.meeko`

No en el `<style>` del `.meeko`, como hizo el piloto. En SSR, Meeko incrusta en el HTML de **cada página** el `<style>` de todos los componentes que pinta (`documentStyleTags`, en `framework-render.ts`): ese CSS se descarga otra vez en cada visita. En una hoja aparte se guarda en caché, y el orden es siempre el mismo.

`meeko build` seguirá quitando lo que la app no usa. `used-styles.ts` ya calcula qué componentes alcanza; en vez de escribir `@source not`, quitará su `@import`.

### 2. Se reutiliza en el HTML, no copiando declaraciones

Un elemento lleva varias clases, cada una con un papel:

```html
<button class="ui-button ui-interactive ui-focus-ring ui-variant-solid ui-tone-primary ui-size-md ui-radius-md"></button>
```

**Cuándo se crea una clase compartida:** cuando la misma pieza, con el mismo significado, está en tres componentes o más. `flex`, `gap-2` o `min-w-0` son lo más repetido hoy, pero no son piezas: se escriben como declaraciones en cada `style.css`. Convertirlas en clases sería rehacer Tailwind.

### 3. Las capas deciden quién gana, no la especificidad

```css
@layer theme, base, ui, components, utilities;
@layer ui.base, ui.context, ui.shared, ui.components, ui.compose;
```

| Capa            | Qué contiene                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| `ui.base`       | Reset y elementos nativos. Opcional, como hoy.                                                               |
| `ui.context`    | Tonos y superficies: sólo declaran variables y el color de la superficie.                                    |
| `ui.shared`     | Clases de eje y piezas compartidas.                                                                          |
| `ui.components` | El `style.css` de cada componente. Ajusta lo compartido.                                                     |
| `ui.compose`    | Un componente que cambia a otro que lleva dentro: `UIButtonGroup` a sus botones, `UICard` a su tabla.        |
| Fuera de `ui`   | Lo de la app: sus utilidades de Tailwind, si las usa, y sus reglas sin capa. Ganan siempre, sin `!important` |

`theme`, `base`, `components` y `utilities` son las capas de Tailwind. Se nombran para que el orden también valga en una app que lo use; sin Tailwind quedan vacías. Los tokens siguen sin capa.

### 4. Tailwind pasa a ser opcional

- Se instala sólo con `modules: ['@meekojs/ui']`. El módulo registra la hoja y desaparece el `@import` obligatorio.
- `theme.css` pasa a `@meekojs/ui/tailwind.css`: una app con Tailwind lo importa y conserva `bg-ui-control`, `text-tone-11` y las demás.
- Ahí se corrige también [#709](https://github.com/meekojs/meeko/issues/709), las variantes `@2xl:` que no generan CSS.

### 5. Es la 3.0

Desaparecen de la API pública las recetas (`buttonTheme`…), `defineTheme`, `appearance`, `mergeClasses`, `themeMergeConfig` y `ui.merge`. Las sustituyen las clases de este documento, que son públicas y valen en HTML que no pinta UI. Las props, `class`, `ui`, los snippets y los tokens no cambian.

## Nombres

Todo lleva `ui-`, en inglés y en kebab-case. La forma dice qué es cada clase:

| Forma                       | Qué es                                     | Ejemplo                             |
| --------------------------- | ------------------------------------------ | ----------------------------------- |
| `ui-<componente>`           | Raíz de un componente                      | `ui-card`, `ui-data-table`          |
| `ui-<componente>__<parte>`  | Una parte; el mismo nombre que en `ui`     | `ui-card__header`                   |
| `ui-<componente>--<opción>` | Una opción que sólo tiene ese componente   | `ui-table--grid`, `ui-button--icon` |
| `ui-<eje>-<valor>`          | Una prop compartida; el eje es la prop     | `ui-size-md`, `ui-radius-lg`        |
| `ui-<pieza>`                | Una pieza compartida                       | `ui-focus-ring`, `ui-notice`        |
| `--ui-<componente>-<cosa>`  | Variable pública, para personalizar        | `--ui-card-padding`                 |
| `--<componente>-<cosa>`     | Variable privada, que nadie debe tocar     | `--card-padding`                    |
| `@keyframes ui-<c>-<gesto>` | Animación                                  | `ui-skeleton-pulse`                 |
| `data-ui-<cosa>`            | Gancho de JavaScript, nunca para dar color | `data-ui-tabs-active`               |

**Por qué `__` y `--`:** con un solo guion, `ui-page-header` podría ser la cabecera de `UIPage` o el componente `UIPageHeader`. Hoy no choca ningún nombre, pero sólo un humano sabría distinguirlos. Con los separadores, una prueba comprueba que cada clase pertenece a la carpeta donde está escrita.

**Estados:** no tienen clase. Se leen de lo que ya dice el HTML: `:hover`, `:disabled`, `[open]`, `[aria-pressed='true']`, `[aria-invalid='true']`, `[aria-busy='true']`. Así el estilo no puede contradecir a la accesibilidad.

### Clases de eje

Una prop compartida se traduce siempre igual. La única excepción al nombre es `color`, que da `ui-tone-*` porque declara la escala `--ui-tone-*`.

| Prop        | Clases                                                                                                | Qué hace                                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `variant`   | `ui-variant-solid`, `-soft`, `-surface`, `-outline`, `-subtle`, `-ghost`, `-link`, `-glass`, `-plain` | Pinta fondo, texto y borde con el tono.                                                                           |
| `color`     | `ui-tone-primary`, `-secondary`, `-neutral`, `-success`, `-info`, `-warning`, `-danger`, `-auto`      | Declara `--ui-tone-1…12` y su contraste.                                                                          |
| `size`      | `ui-size-xs`, `-sm`, `-md`, `-lg`, `-xl`                                                              | Declara `--size-height`, `--size-padding` y `--size-font`. Un botón, un campo y una casilla las leen a su manera. |
| `radius`    | `ui-radius-none`, `-xs`, `-sm`, `-md`, `-lg`, `-xl`, `-2xl`, `-3xl`, `-full`                          | Fija `border-radius`.                                                                                             |
| `elevation` | `ui-elevation-none`, `-xs`, `-sm`, `-md`, `-lg`, `-xl`, `-2xl`                                        | Fija la sombra.                                                                                                   |

`ui-interactive` activa el hover y el pulsado de la variante. Una card o un badge no la llevan; un botón, sí. Sustituye al filtro `still()`.

### Piezas compartidas

| Clase                                                                                     | Qué es                                      | Quién la usa                                                   | Sale de                 |
| ----------------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- | ----------------------- |
| `ui-focus-ring`, `ui-focus-ring--inset`                                                   | Línea y halo de foco, por fuera o dentro    | Todo lo enfocable                                              | `base/focus.ts`         |
| `ui-choice` (`__input`, `__text`, `__description`, `__error`)                             | Fila de una casilla con su texto            | Checkbox, Switch, RadioGroup, SegmentedControl, DataTable      | `base/choice.ts`        |
| `ui-notice` (`__icon`, `__content`, `__title`, `__description`, `__actions`, `__dismiss`) | Caja de un aviso                            | Alert, Toast, Empty                                            | `base/message.ts`       |
| `ui-fold`, `ui-fold__summary`                                                             | `<details>` que se pliega                   | Accordion, Disclosure, NavigationTree, Sidebar                 | `base/disclosure.ts`    |
| `ui-chevron`                                                                              | La flecha que gira al abrir                 | Los cuatro de `ui-fold`, TableOfContents, Trace                | `base/chevron.ts`       |
| `ui-joined`, `ui-joined--vertical`, `ui-joined--divided`                                  | Controles pegados en una pieza              | ButtonGroup, ToggleGroup                                       | `base/group.ts`         |
| `ui-pending`                                                                              | Esconde el contenido mientras carga         | Modal, Drawer, Popover, HoverCard, Disclosure, Accordion, Tabs | `base/covered.ts`       |
| `ui-scroll-fade-x`, `-y`                                                                  | Difumina el lado con más contenido          | Los que ya la usan                                             | Ya existe               |
| `ui-shell-bar`, `ui-side-column`, `ui-window-shell`, `ui-skip-link`                       | Partes de un armazón de página              | Layouts                                                        | Sus archivos de `base/` |
| `ui-icon`, `ui-spinner`, `ui-sr-only`, `ui-mark-tooltip`                                  | Icono, giro, texto oculto, valor de gráfico | Varios                                                         | Sus archivos de `base/` |
| `ui-surface-*`, `ui-paint-*`, `ui-context-*`                                              | Superficies de color                        | Card, LinkCard, Alert, Toast, flotantes                        | Ya existen, sin cambios |

`ui-joined` sólo tiene dos usuarios, pero se comparte igualmente: es una estructura entera que ya va junta hoy.

**Si la pieza ya es un componente, se usa su clase**, sin inventar otra:

- `ui-button`: IconButton, CopyButton, Link, Toggle, Pagination y los disparadores de Menu.
- `ui-input`: Textarea, NumberInput, DateField y los disparadores de Select y Combobox.
- `ui-popover`: Menu, Select, Combobox, HoverCard, Menubar, NavigationMenu, DatePicker y Tooltip.
- `ui-modal`: Drawer, CommandPalette, SettingsModal y Tour, sólo en lo que ya comparten.

### Clases públicas que cambian de nombre

| Hoy                         | 3.0            |
| --------------------------- | -------------- |
| `tone-<color>`              | `ui-tone-*`    |
| `meeko-ui-prose`            | `ui-prose`     |
| `meeko-ui-sr-only`          | `ui-sr-only`   |
| `meeko-ui-component`        | `ui-component` |
| Las demás `meeko-ui-<cosa>` | `ui-<cosa>`    |

Las utilidades `bg-tone-9` y `text-tone-11` del puente de Tailwind no cambian.

## Archivos

```text
src/app/styles/
  main.css             orden de las capas e imports, en un solo sitio
  tokens/              palette.css, tokens.css, fonts.css, hues.css
  context/             tones.css, surfaces.css
  base.css
  shared/              axes.css (variant, size, radius, elevation) y un archivo por pieza:
                       focus-ring.css, choice.css, notice.css, fold.css, joined.css, shell.css…
  content/             prose.css, code.css
  view-transitions.css
  tailwind.css         el puente opcional
src/app/components/Card/
  Index.meeko
  style.css            sustituye a theme.ts
  types.ts             las props, con sus valores escritos
src/app/utils/look.ts  de props a clases de eje
```

Las rutas públicas (`@meekojs/ui/styles/prose.css`, `@meekojs/ui/hues`…) no cambian aunque se muevan los archivos.

## Cómo queda un componente

`look()` es el único código que sustituye a `tv()`: une las clases de eje de las props, con sus valores por defecto. Los valores salen de listas `as const` en `look.ts`, de las que derivan los tipos, así que un valor mal escrito no compila.

```meeko
<span bind:class="['ui-badge ui-component', look({ variant, color, radius }, defaults), theme.ui.base, theme.class]">
	<span
		if="dot"
		bind:class="['ui-badge__dot', theme.ui.dot]"
	/>
	<render snippet="snippets.default" />
</span>
```

```css
/* Badge/style.css */
@layer ui.components {
	.ui-badge {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1-5);
		border: var(--ui-border-width) solid transparent;
		padding: var(--ui-space-0-5) var(--ui-space-2);
		font: var(--ui-font-weight-medium) var(--ui-font-size-xs) / var(--ui-line-height-snug) var(--ui-font-sans);
		white-space: nowrap;
	}

	.ui-badge__dot {
		border-radius: var(--ui-radius-full);
		background-color: currentColor;
		width: var(--ui-badge-dot-size);
		height: var(--ui-badge-dot-size);
	}
}
```

```css
/* shared/axes.css */
@layer ui.shared {
	.ui-variant-soft {
		background-color: var(--ui-tone-3);
		color: var(--ui-tone-11);

		&.ui-interactive:not(:disabled):hover {
			background-color: var(--ui-tone-4);
		}
	}
}
```

## Reglas al escribir

1. Toda regla va en su capa. Sin `!important`.
2. Un `style.css` sólo escribe clases de su componente. Lo que toca a otro va en `@layer ui.compose`, en el archivo del que contiene.
3. Clases, no etiquetas ni `id`. Las etiquetas, sólo para contenido que escribe la app, y con `:where()`.
4. Un nivel de anidado, y sólo para estados y opciones del mismo elemento.
5. Los valores salen de los tokens. Única excepción, como hoy: el ancho de un `@media` o un `@container`.
6. Propiedades lógicas (`padding-inline`, `inset-inline-start`), para RTL.
7. Un componente no fija en su raíz lo que ya fija un eje que admite.
8. Cada animación lleva su `prefers-reduced-motion`.

Las reglas 1, 2, 3, 5 y 7 las comprueba `tests/css-architecture.test.mjs`, y también que cada clase del CSS se usa en una plantilla y al revés.

## Fases

Una PR por fase hacia `main`. Las recetas públicas siguen exportadas hasta la última, así que quien las importa no se rompe a mitad de camino. No se publica una versión menor mientras dure; un arreglo urgente de la 2.x sale de una rama desde su etiqueta.

Se va **de dentro afuera**: mientras conviven los dos sistemas, las utilidades de Tailwind ganan a la capa `ui`. Un contenedor sin migrar puede ajustar a un hijo migrado, pero no al revés. Así no hace falta el parche que necesitó la card del piloto.

| Fase            | Qué entra                                                                                                                                                                                                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0. Cimientos    | Capas, `axes.css`, `shared/`, `look()`, comparador visual, prueba de arquitectura y carga de `style.css` por componente. No cambia ningún componente.                                                                                                                                        |
| 1. Piezas base  | Text, TextLink, Prose, Container, Separator, AspectRatio, Kbd, Badge, StatusDot, Spinner, Skeleton, Progress, Avatar, Button, IconButton, CopyButton, Link, Toggle, ButtonGroup, ToggleGroup                                                                                                 |
| 2. Campos       | Field, FieldGroup, FormErrors, Input, InputGroup, Textarea, NumberInput, InputOTP, FileInput, ColorInput, Checkbox, Switch, RadioGroup, SegmentedControl, Slider, AutoField                                                                                                                  |
| 3. Flotantes    | Popover, Tooltip, Hint, HoverCard, Menu, ContextMenu, Menubar, Select, Combobox, Calendar, DateField, DatePicker, DateRange, Modal, Drawer, CommandPalette, Tour, Alert, Toast, App                                                                                                          |
| 4. Contenido    | Card, LinkCard, Item, Empty, Table, DataTable, DescriptionList, Stat, BarList, Chart, Sparkline, Code, CodeBlock, Diff, Accordion, Disclosure, Tabs, Steps, Carousel, Resizable, ScrollArea, Marker, Blog, PostMeta                                                                          |
| 5. Navegación   | Breadcrumb, Pagination, NavigationMenu, NavigationTabs, NavigationTree, PageNavigation, TableOfContents, Sidebar, Header, Footer, Layout, Page, PageHeader, Section, SectionHeader, SplitView, SettingsModal, AccountSwitcher, LocaleSwitcher, LocaleSuggestion, ThemeToggle, PageFeedback   |
| 6. Conversación | Message, MessageScroller, Bubble, Composer, Conversations, Attachment, Trace, Questionnaire y el editor de Markdown                                                                                                                                                                          |
| 7. Retirada     | Borrar las recetas, Tailwind y sus dependencias; renombrar las clases públicas; puente `tailwind.css`; `DESIGN.md`, `CHANGELOG.md` y guía de migración. Después, probar con el paquete local las cuatro webs de meekojs/meeko y diegootayza.com. La 3.0 se publica sólo con tu autorización. |

Los componentes de `internal/` se migran con el primero que los usa.

**La fase 0 confirma tres cosas antes de seguir.** Si alguna falla, se corrige el plan, no se improvisa:

1. Que el orden de las capas se mantiene en `meeko dev`, en `meeko build` y con Tailwind en la app.
2. Que Vite resuelve los `@import` del paquete sin Tailwind y que `ui.tokens` sigue llegando.
3. Que quitar los `style.css` sin usar deja en la hoja sólo lo que la app alcanza.

## Cómo se comprueba

Cada fase se fusiona cuando:

- **El aspecto es el mismo.** El comparador del piloto (`scripts/pilot/compare.mjs`) se amplía a todos los componentes: pinta cada combinación de props con lo publicado y con lo nuevo, en claro y oscuro, y compara los estilos calculados de cada elemento. Toda diferencia se corrige o se anota como intencionada.
- **Los estados también.** Hover, foco, pulsado, deshabilitado e inválido, además de RTL y `forced-colors`, que el piloto no cubría.
- **El CSS no crece.** Referencias del piloto con Tailwind: 18,3 KB (gzip) en una app con sólo `UICard` y 22,5 KB con ocho componentes.
- **Pasan las pruebas.** Las que buscan nombres de clase de Tailwind se reescriben para comprobar el estilo calculado o la clase nueva; ninguna se borra sin sustituta.

## Qué notará una app

- `class="bg-amber-500"` sobre un botón gana también al pasar el puntero: el hover del componente deja de verse, salvo que la app escriba el suyo.
- Con dos utilidades en conflicto entre `ui.defaults` y la instancia, decide el orden de la hoja. Para los valores por defecto se usan las props.
- `ring-*` sobre algo con `elevation` sustituye la sombra en vez de sumarse.
- `text-sm` en la raíz cambia también el interlineado.
- Quien importa recetas (`buttonTheme`…) escribe las clases: `ui-button ui-variant-outline ui-tone-neutral ui-size-sm`.
