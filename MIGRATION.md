# Migrar a la 5.0

La 5.0 sustituye todas las piezas del paquete. Cambian el aspecto, los nombres de las clases, las variables CSS y buena parte de las props; varias piezas desaparecen. No es una actualización de una tarde: cuenta con revisar cada pantalla.

Lo que se gana: un solo sistema de superficies (`variant`, `border`), formularios con su etiqueta, su ayuda y su error en la misma pieza, y ninguna dependencia de Tailwind ni de Radix.

## 1. Antes de actualizar

- `@meekojs/meeko` 2.18 o posterior.
- `@meekojs/editor` 2.0 o posterior, si tu app lo usa: la 1 es para la 4.
- `@meekojs/eslint-plugin` 2.0.4 o posterior: con una anterior, ESLint no arranca. Si activaste `meeko/ui-color-tokens` o `meeko/ui-spacing-var`, quítalas: son para la 4.

## 2. La configuración

| En `ui`                               | En la 5.0                                                                        |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `tokens.primary`, `font` y `fontMono` | Igual                                                                            |
| Los demás `tokens`                    | Una variable CSS en la hoja de tu app: mira la tabla del paso 4                  |
| `fonts.sans` y `fonts.mono`           | Igual. `fonts.display` ya no existe: los títulos llevan la fuente de la interfaz |
| `defaults`                            | Escribe la prop donde usas la pieza, o haz un componente tuyo que la envuelva    |
| `base`                                | Ya no existe: las piezas necesitan la base del paquete                           |
| `locale` y `messages`                 | Igual, con otras claves: los tipos de `ui.messages` dicen cuáles                 |

Una opción que ya no existe detiene el arranque con un error que dice qué hacer.

Geist Mono ya no va en el paquete. El código usa la fuente del sistema; para otra, `ui.fonts.mono`.

Los iconos de las piezas van dentro del paquete. Los que tu app elige por datos, como los de un menú lateral (`icon: 'lucide:house'`), necesitan `@meekojs/icon` y su nombre en `icon.include`.

## 3. La raíz de la app

Envuelve la aplicación una sola vez, en `app/app.meeko`:

```html
<template>
	<UIApp><MeekoOutlet /></UIApp>
</template>
```

`UIApp` pinta los avisos de `useToast()`, lo que abren `useModal()` y `useConfirm()`, los tooltips y el enlace para saltar al contenido. Sin él, esos composables lanzan un error que lo dice.

## 4. Tailwind y el CSS

El paquete ya no usa Tailwind ni ofrece `@meekojs/ui/tailwind.css`, `tailwind-hues.css`, `hues` ni las hojas `styles/code.css`, `styles/fonts.css` y `styles/prose.css`. Quita esos `@import`.

Tu app puede seguir con Tailwind mientras lo retiras, pero ahora registra ella su plugin: hasta la 4 lo hacía el paquete. Sin él, las piezas se ven bien y tus utilidades no tienen estilos. Con `tailwindcss` y `@tailwindcss/vite` instalados, crea un módulo:

```ts
// modules/tailwind.ts
import { defineMeekoModule } from '@meekojs/meeko/framework'
import tailwindcss from '@tailwindcss/vite'

export default defineMeekoModule({
	meta: { name: 'tailwind' },
	setup: (_options, meeko) => meeko.addVitePlugin(tailwindcss()),
})
```

```ts
// meeko.config.ts
export default defineMeekoConfig({ modules: ['@meekojs/ui', './modules/tailwind'] })
```

Ten en cuenta dos cosas:

- Todo lo del paquete está en la capa `ui`, por debajo de `components` y `utilities`: tus utilidades ganan.
- `--text-lg`, `--font-sans`, `--font-mono`, `--spacing`, `--radius-md` y `--radius-lg` se llaman igual en Tailwind 4. Si las cambias en su `@theme`, cambian también en las piezas.

| Antes                                                    | Ahora                                                                  |
| -------------------------------------------------------- | ---------------------------------------------------------------------- |
| `--ui-color-bg`                                          | `--color-bg-level-0`                                                   |
| `--ui-color-surface`                                     | `--color-bg-level-1`                                                   |
| `--ui-color-text`, `--ui-color-text-soft`                | `--color-text`, `--color-text-muted`                                   |
| `--ui-color-border`, `--ui-color-border-strong`          | `--color-border`, `--color-border-strong`                              |
| `--ui-color-primary`, `--ui-color-primary-text`          | `--color-primary`, `--color-primary-text`                              |
| `--ui-color-danger`, `success`, `warning`, `info`        | `--color-danger`, `--color-success`, `--color-warning`, `--color-info` |
| Las variantes `-hover`, `-soft`, `-active` y las escalas | No existen: cada estado se calcula del color de la pieza               |
| `--ui-control-height-md`                                 | `--size-control`                                                       |
| `--ui-font-sans`, `--ui-font-mono`                       | `--font-sans`, `--font-mono`                                           |

Las clases de las piezas empiezan por `ui-`. Las del campo `classes` de `api.json` sólo cambian en una versión mayor; las demás son internas. Para retocar una pieza, pásale tu clase con `class`. La prop `ui`, que daba clases a sus partes, ya no existe.

## 5. Lo que comparten las piezas

| Antes                                                     | Ahora                                                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `variant="solid"`, `"surface"`, `"outline"`…              | `variant`: `default`, `page`, `ghost` o `inverted`. La acción principal es `inverted`, con tu marca     |
| `color="success"`                                         | `status="success"` donde la pieza dice cómo está algo; un botón que no se puede deshacer lleva `danger` |
| `radius`                                                  | `rounded` donde tiene sentido                                                                           |
| `size` de `xs` a `xl`                                     | Una medida. `UIButton` tiene además `sm`                                                                |
| `to` y `params`                                           | `href`, con `href('/clients/[id]', { params })` de Meeko                                                |
| `UIField` alrededor de cada control                       | `label`, `description` y `error` en el propio control. `UIField` queda para un control tuyo             |
| `labelBy`, `disabledBy`… en `UISelect` y `UICombobox`     | Opciones `{ value, label, … }`                                                                          |
| `beforeDismiss`, `closeOnEscape`, `closeOnBackdrop`       | `UIForm` avisa al modal de que hay cambios, y este pregunta antes de perderlos                          |
| `lazy`, `loadingDelay` y los snippets `loading` y `error` | `load` en `UIModal` y `UIDrawer`                                                                        |

## 6. Las piezas que ya no están

| Pieza                                            | En su lugar                                                                                  |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `UIIconButton`                                   | `UIButton` con `label` y sólo un icono dentro                                                |
| `UIToggle`                                       | `UIButton` con `aria-pressed`                                                                |
| `UIToggleGroup`                                  | `UISegmentedControl`, o `UICheckboxGroup` si se eligen varias                                |
| `UILink`, `UITextLink`, `UILinkCard`             | `UIButton` con `href`, un `<a>`, o `UIItem` con `href`                                       |
| `UISwitch`                                       | `UICheckbox` con `type="switch"`                                                             |
| `UIDateField`, `UIDatePicker`, `UIDateRange`     | `UIDateInput`, con `mode="range"` o `mode="datetime"`                                        |
| `UIFieldGroup`                                   | `UIField` con `group`, o `UICheckboxGroup`                                                   |
| `UIInputGroup`                                   | Los snippets `icon` y `action` de `UIInput`                                                  |
| `UIDataTable`                                    | `UITable`                                                                                    |
| `UIDisclosure`                                   | `UIAccordionItem`                                                                            |
| `UIThemeToggle`                                  | `UITheme`                                                                                    |
| `UITooltip`                                      | `tooltip` en `UIButton`, o `data-tooltip` en cualquier elemento                              |
| `UIToast`                                        | `useToast()`                                                                                 |
| `UIHeader`, `UINavigationMenu`                   | `UINavbar`                                                                                   |
| `UINavigationTree`                               | `UINavList`                                                                                  |
| `UINavigationTabs`                               | `UINavTabs`                                                                                  |
| `UIContainer`                                    | `UIPage`                                                                                     |
| `UISectionHeader`                                | `UISection`                                                                                  |
| `UIResizable`                                    | `UISplitView`                                                                                |
| `UIItemGroup`                                    | `UIItemList`                                                                                 |
| `UIStatusDot`                                    | `UIBadge` con `status`                                                                       |
| `UIAttachment`, `UIAttachmentGroup`              | `UIFileList`                                                                                 |
| `UIBarList`                                      | `UIChart` con `horizontal`                                                                   |
| `UIBubble`, `UIBubbleGroup`, `UIMessageScroller` | `UIMessage` y `UIMessageList`                                                                |
| `UIText`, `UICode`, `UIKbd`, `UISeparator`       | El elemento de HTML: `<p>`, `<code>`, `<kbd>`, `<hr>`. Dentro de `UIProse` ya tienen aspecto |
| `UIScrollArea`, `UIAspectRatio`                  | CSS: `overflow: auto` y `aspect-ratio`. Las barras ya llevan el aspecto del paquete          |
| `UILayout*`                                      | Las pantallas de `playground/app/pages/demo` y sus `layouts`, para copiar y adaptar          |
| `UIQuestionnaire`                                | `UISteps` con `UIForm`                                                                       |

Sin sustituto: `UIAccountSwitcher`, `UIBlogArticle`, `UIBlogPosts`, `UIButtonGroup`, `UICarousel`, `UIColorInput`, `UIContextMenu`, `UIConversations`, `UIHint`, `UIHoverCard`, `UILocaleSuggestion`, `UIMarker`, `UIMenubar`, `UIPageFeedback`, `UIPageNavigation`, `UIPostMeta`, `UISettingsModal`, `UITour` y `UITrace`. Si tu app usa alguna, cópiala de la 4.0 a tus componentes o [cuéntalo](https://github.com/meekojs/meeko/issues).

De `@meekojs/ui/runtime` desaparecen `copyText`, `useModalParam`, `useScrolled`, `useScrollLock` y `useUILocales`. `withViewTransition` sale ahora de `@meekojs/meeko`.

## 7. Comprueba

`meeko check` señala cada prop y cada pieza que ya no existe. Lo que no ve son tus propias reglas sobre clases `ui-…` y variables `--ui-…`: búscalas en el proyecto. Después, abre cada pantalla en claro, en oscuro y en un teléfono.

# Migrar a la 4.0

En la 4.0 sólo cambia el editor de Markdown: `UIMarkdownEditor` está en su propio paquete, [`@meekojs/editor`](https://github.com/meekojs/editor). Si tu app no lo usa, actualiza y no toques nada más.

El componente, sus props y sus clases son los mismos. Puedes cambiarlo antes de subir a la 4.0: el paquete nuevo funciona con `@meekojs/ui` desde la 3.1.

1. Instala `@meekojs/editor` (con la 4.0, la 1.0.1 o posterior) y quita del `package.json` las dependencias de Crepe, CodeMirror y `@lezer/highlight` que sólo usaba el editor.
2. Cambia los nombres:

   | Antes                                            | Ahora                                         |
   | ------------------------------------------------ | --------------------------------------------- |
   | `modules: ['@meekojs/ui', '@meekojs/ui/editor']` | `modules: ['@meekojs/ui', '@meekojs/editor']` |
   | `import { … } from '@meekojs/ui/editor'`         | `import { … } from '@meekojs/editor'`         |
   | `ui.messages.<idioma>.markdownEditor`            | `editor.messages.<idioma>`                    |
   | `ui.defaults.markdownEditor`                     | La prop `class` o `ui` de cada editor         |

3. Comprueba con `meeko check` y `meeko build`.

# Migrar a la 3.0

En la 3.0 los componentes se pintan con CSS puro. Los modelos, los eventos y los snippets no cambian, y de las props sólo se retiran las que ya estaban en desuso: una app que sólo usa los componentes y `ui.tokens` apenas toca su instalación. Tiene más trabajo la que usa las recetas de `@meekojs/ui/theme`, las clases `tone-*` o los selectores `meeko-ui-*`.

La lista completa de cambios está en el [CHANGELOG](CHANGELOG.md).

## 1. Decide si sigues con Tailwind

El módulo registra solo las hojas de los componentes, así que Tailwind deja de ser obligatorio.

**Si tu app usa sus utilidades** (`p-4`, `bg-ui-surface`), decláralo: el paquete ya no lo instala.

```sh
pnpm add tailwindcss @tailwindcss/vite
```

```css
/* app/styles/main.css */
@import 'tailwindcss';
@import '@meekojs/ui/tailwind.css';
```

El módulo registra `@tailwindcss/vite` si está instalado. Si la hoja importa Tailwind y falta el plugin, `meeko dev` y `meeko build` avisan. `@import '@meekojs/ui'` sigue funcionando: es la misma hoja con el nombre anterior.

**Si no las usa**, quita `tailwindcss` y los dos imports. No hay que importar nada en su lugar.

## 2. Cambia los nombres

| Antes                                    | Ahora                                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `tone-primary`, `tone-auto`…             | `ui-tone-primary`, `ui-tone-auto`…                                      |
| `meeko-ui-prose`, `meeko-ui-sr-only`     | `ui-prose`, `ui-sr-only`                                                |
| `data-meeko-ui-*`                        | `data-ui-*`                                                             |
| `group/page`, `group/sidebar` en la raíz | La clase del componente: `.ui-page`, `.ui-sidebar`                      |
| Capa `ui-base`                           | `ui.base`                                                               |
| `slots` en `api.json`                    | `parts`, con la clase de cada parte                                     |
| Transición `ui-toast` y `ui-toast-swipe` | `ui-toast-right` y `ui-toast-left`; el tipo es siempre `ui-toast-close` |

Las utilidades del tono no cambian: `bg-tone-9`, `text-tone-11` y `border-tone-7` leen el tono del elemento, así que `tone-danger text-tone-11` pasa a `ui-tone-danger text-tone-11`.

Busca lo que queda, también en las clases que se componen en el código (`'tone-' + color`):

```sh
grep -rnE "(^|[^-])tone-(primary|secondary|neutral|success|info|warning|danger|auto|custom)|'tone-'|meeko-ui-|@meekojs/ui/theme|group/(page|sidebar)" app
```

### Props en desuso

| Antes          | Ahora        | Componentes                                                           |
| -------------- | ------------ | --------------------------------------------------------------------- |
| `ariaLabel`    | `label`      | `UIButton`, `UIToggle`, `UILink`, `UIContainer`, `UISegmentedControl` |
| `triggerClass` | `ui.trigger` | `UIPopover`, `UITooltip`, `UIHoverCard`, `UICommandPalette`           |
| `size`         | `width`      | `UIContainer`, `UIHeader`, `UIFooter`                                 |

```html
<!-- Antes: <UIPopover triggerClass="filters">, <UIButton iconOnly ariaLabel="Cerrar"> -->
<UIPopover bind:ui="{ trigger: 'filters' }">…</UIPopover>
<UIButton iconOnly label="Cerrar">…</UIButton>
```

`meeko check` señala cada una. Corrígelas antes de publicar: un botón de icono con `ariaLabel` se queda sin nombre para un lector de pantalla. `UIMenu`, `UIDateRange` y `brand` conservan su `ariaLabel`: no lo cambies en toda la app a la vez.

## 3. Sustituye las recetas

`@meekojs/ui/theme` y `@meekojs/ui/theme/hues` desaparecen, con `buttonTheme`, `defineTheme`, `appearance` y `mergeClasses`. Usa el componente siempre que puedas. Donde sólo valga una clase, escribe las del componente:

```html
<!-- Antes: bind:class="buttonTheme({ variant: 'outline', color: 'neutral', size: 'sm' })" -->
<a
	href="/"
	class="ui-component ui-button ui-interactive ui-focus-ring ui-variant-outline ui-tone-neutral ui-size-sm ui-radius-md"
>
	Volver
</a>
```

`meeko build` sólo conserva la hoja de los componentes que la app usa. Si usas las clases de un componente que no aparece en ninguna plantilla, sus estilos faltarán en producción: usa el componente al menos una vez o escribe tu propia regla.

Para tus propias recetas, instala `tailwind-variants` o `tailwind-merge` en la app.

## 4. Revisa tus ajustes sobre los componentes

Los estilos de UI van en capas por debajo de `utilities` y ya no se fusionan con Tailwind Merge. Tus clases ganan siempre, con cuatro diferencias:

- **Una clase que antes no hacía nada puede aplicarse ahora.** Si un `class` o una parte de `ui` cambia de aspecto, es esa clase: quítala o ajústala.
- **Una utilidad de fondo gana también al pasar el puntero.** `class="bg-amber-500"` en un botón necesita su `hover:bg-amber-600`.
- **`text-sm` cambia además el interlineado.** Añade `leading-*` si quieres otro.
- **Entre dos utilidades tuyas en conflicto decide la hoja de Tailwind,** no el orden en el atributo. Deja sólo una.

`ring-*` sobre algo con `elevation` sustituye su sombra. La opción `ui.merge` desaparece.

## 5. Revisa el contenido

El reset sólo alcanza a los componentes. Los párrafos, las listas y los enlaces de la app conservan el aspecto del navegador, salvo que importe el preflight con `@import 'tailwindcss'`. Si importas sólo `tailwindcss/theme.css` y `tailwindcss/utilities.css`, nada cambia.

Dentro de `UIProse` vuelven las viñetas y los números de las listas, que el preflight quitaba.

## 6. Tipos

| Antes                                   | Ahora                                                                        |
| --------------------------------------- | ---------------------------------------------------------------------------- |
| `UIComponentDefaults<typeof statTheme>` | `UIComponentDefaults<UIStatProps>`                                           |
| `UIThemeProps`, `UIVariantSlots`        | Las props de cada componente (`UICardProps['variant']`, `UICardProps['ui']`) |
| `UIMergeOptions`                        | Sin sustituto                                                                |

## 7. Tailwind: medidas y tonos crudos

- **Las consultas de contenedor `@xs:` a `@3xl:` funcionan.** Puedes volver de `@min-[48rem]:` a `@3xl:`.
- **`max-w-md` sigue leyendo `--ui-container-md`,** pero `w-md`, `min-w-md`, `basis-md` y `columns-md` toman la medida de Tailwind.
- **`@meekojs/ui/hues` ya no crea utilidades.** Da las variables `--color-crimson-*` y los tonos `ui-tone-crimson`. Para `bg-crimson-3`, añade `@import '@meekojs/ui/tailwind-hues.css';` después.

## Comprueba el resultado

1. `meeko check` encuentra los imports, los tipos y las props retirados.
2. El `grep` del paso 2 encuentra las clases, que `meeko check` no ve.
3. Abre las pantallas donde ajustas un componente con `class` o `ui`, en claro, en oscuro y con el puntero encima.
4. Repasa los campos de formulario: ahora tienen el fondo de la página, no el gris de los controles. Con `variant="soft"` vuelve el relleno gris.
