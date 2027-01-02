# @meekojs/ui

Componentes visuales y estilos para [Meeko]: formularios, navegación, tablas, modales y temas, con HTML nativo y CSS puro. Es un paquete del mismo ecosistema, con versión propia, que se activa como módulo del framework.

**Documentación y ejemplos: [ui.meekojs.com](https://ui.meekojs.com).** Referencia completa de la API: [meekojs.com/docs/ui-api](https://meekojs.com/docs/ui-api).

## Instalación

Necesitas Node.js 24 o superior y `@meekojs/meeko` `>=2.18 <3`.

```sh
bun add @meekojs/ui
```

```ts
// meeko.config.ts
import { defineMeekoConfig } from '@meekojs/meeko/framework'

export default defineMeekoConfig({
	modules: ['@meekojs/ui'],
	theme: true,
	document: { head: { meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content' }] } },
})
```

```html
<!-- app/app.meeko -->
<template>
	<UIApp><MeekoOutlet /></UIApp>
</template>
```

El módulo registra las piezas con el prefijo `UI`, sus estilos y la fuente: no hay que importar ninguna hoja. `UIApp` va una sola vez y pinta los avisos, los modales que se abren desde el código y los tooltips. `theme: true` activa los temas del framework. El `viewport` es opcional: ajusta la página al teclado y a la muesca del teléfono.

## Ejemplo mínimo

```html
<script lang="ts">
	const name = signal('')

	const { add } = useToast()
</script>

<template>
	<UIInput
		description="Como quieres que te llamen."
		label="Nombre"
		model="name"
	/>
	<UIButton
		variant="inverted"
		on:click="() => add({ status: 'success', title: 'Guardado' })"
	>
		Guardar
	</UIButton>
</template>
```

## Personalizar

**La marca** es un solo color, y es opcional. Sin él, lo que destaca es negro o blanco. El color de lo que va encima se calcula para que siempre se lea.

```ts
ui: { tokens: { primary: '#3d63dd' } }
```

**Los demás colores y medidas** son variables CSS, y se cambian en la hoja de tu app: `:root { --color-border: … }`. `--color-selected` lleva tu color a lo elegido, y `--space-card` o `--space-section` cambian el aire de todas las piezas a la vez. La lista está en [DESIGN.md](DESIGN.md).

**Una pieza** se elige con `variant`, `border`, `size` y `status` donde aplican, y admite tu clase con `class`. Los estilos del paquete van en una capa CSS por debajo de los tuyos: cualquier regla de tu hoja gana, sin `!important`.

**Una parte de una pieza** se cambia por su clase: `.ui-card-title { … }`. Las que puedes usar están en el campo `classes` de cada pieza en `api.json`, y sólo cambian en una versión mayor. Las demás clases `ui-` son internas.

**Otros valores por defecto:** haz un componente tuyo que envuelva la pieza.

**Sustituir una pieza:** un componente de tu app con su nombre, como `app/components/UIButton.meeko`, ocupa su sitio en tus plantillas. Las piezas del paquete siguen usando el suyo. Para escribirlo sobre el original, declara un alias:

```ts
alias: { '#ui/': 'node_modules/@meekojs/ui/dist/app/components/' }
```

```html
<!-- app/components/UIButton.meeko -->
<script lang="ts">
	import type { UIButtonProps } from '@meekojs/ui/runtime'

	import * as Original from '#ui/UIButton.meeko'

	const { rounded = true, ...rest } = defineProps<UIButtonProps>()

	const emit = defineEmits<{ click: [event: MouseEvent] }>()

	const snippets = defineSnippets<{ default: [] }>()
</script>

<template>
	<Original
		bind:rounded="rounded"
		bind="rest"
		on:click="(event) => emit('click', event)"
	>
		<render snippet="snippets.default" />
	</Original>
</template>
```

Los eventos, modelos y snippets de la pieza se declaran y se pasan uno a uno. Si falta un evento que usas, `meeko check` lo señala.

**Otra fuente:** instala su paquete de [Fontsource](https://fontsource.org), que tiene las de Google Fonts, y nómbralo en `ui.fonts`. El módulo la declara, la sirve desde tu web y precarga sólo su alfabeto principal. Geist, la del paquete, deja de copiarse.

```ts
ui: { fonts: { sans: '@fontsource-variable/open-sans', mono: '@fontsource-variable/jetbrains-mono' } }
```

**Otra letra sólo en unas páginas:** cambia `--font-sans` en su raíz y, para que no precarguen también la del módulo, pon ahí tu enlace con la clave `meeko-ui-font`: ocupa su sitio.

```ts
useHead({ link: [{ key: 'meeko-ui-font', rel: 'preload', href: '/fonts/brand.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' }] })
```

**Los textos** salen en español o en inglés, según el idioma de `@meekojs/i18n` o `ui.locale`. Con `ui.messages` cambias los que quieras o añades otro idioma.

## Iconos

Los de las piezas van dentro del paquete. Los tuyos, con [`@meekojs/icon`](https://github.com/meekojs/icon): añade su módulo y usa `<UIIcon name="lucide:plus" />`. Los que eliges por datos, como los de un menú lateral, van además en `icon.include`. Para que midan lo mismo que los de las piezas, `icon: { size: '16px' }`.

## Desarrollo

En una copia del [repositorio](https://github.com/meekojs/ui), `bun install` y `bun run dev` abren en `http://localhost:4180` una página por pieza, con todos sus ejemplos, y pantallas enteras (acceso, panel, web y WhatsApp) para copiar y adaptar.

## Más información

- [Instalación](https://ui.meekojs.com/installation) y [temas](https://ui.meekojs.com/theming)
- [Todos los componentes](https://ui.meekojs.com/components)
- [Guía de Meeko UI](https://meekojs.com/docs/ui)

[Meeko]: https://meekojs.com
