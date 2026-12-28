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
