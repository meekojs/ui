# @meekojs/ui

Componentes visuales y estilos para [Meeko]: formularios, navegación, tablas, modales y temas, con HTML nativo y CSS puro. Es un paquete del mismo ecosistema, con versión propia, que se activa como módulo del framework.

**Documentación y ejemplos: [ui.meekojs.com](https://ui.meekojs.com).** Referencia completa de la API: [meekojs.com/docs/ui-api](https://meekojs.com/docs/ui-api).

## Instalación

Necesitas Node.js 24 o superior y `@meekojs/meeko` `>=2.1 <3`.

```sh
pnpm add @meekojs/ui
```

```ts
// meeko.config.ts
import { defineMeekoConfig } from '@meekojs/meeko/framework'

export default defineMeekoConfig({
	modules: ['@meekojs/ui'],
	theme: true,
})
```

El módulo registra los componentes con el prefijo `UI`, sus estilos y la base global. No hay que importar ninguna hoja. `theme: true` activa los temas del framework y es opcional.

`meeko build` deja en el CSS sólo los componentes que la aplicación alcanza. Si el código compone un nombre en ejecución (`` `UIChart${tipo}` ``), conserva todos los que empiezan así y avisa. Un nombre que llega de fuera del código, como una base de datos, no se detecta: escríbelo en algún archivo.

## Personalizar

El aspecto se elige con `variant` y `color`, más `size` y `radius` donde aplican: `<UIBadge variant="solid" color="success">`. Para adaptarlo a tu marca, de lo general a lo concreto:

1. **Tokens:** `ui.tokens` en `meeko.config.ts`, o las variables `--ui-*` en tu hoja.
2. **Un componente:** su familia de variables (`--ui-card-title-size`).
3. **Una parte:** su clase (`.ui-card__title`), o la prop `ui` en una instancia: `<UICard bind:ui="{ title: 'pricing-title' }">`. `class` llega a la raíz.

**Otra fuente:** instala su paquete de [Fontsource](https://fontsource.org), que tiene las de Google Fonts, y nómbralo en `ui.fonts`:

```ts
ui: { fonts: { sans: '@fontsource-variable/open-sans', mono: '@fontsource-variable/jetbrains-mono' } }
```

El módulo la declara, la sirve desde tu web y precarga sólo el alfabeto principal de `sans`. `display` cambia la de los títulos de marca.

Los estilos de UI van en capas CSS por debajo de los tuyos: cualquier regla de tu hoja gana, sin `!important`.

## Con Tailwind

Es opcional. Instala `tailwindcss` y `@tailwindcss/vite` 4 y empieza `app/styles/main.css` con

```css
@import 'tailwindcss';
@import '@meekojs/ui/tailwind.css';
```

El módulo registra el plugin de Vite. La segunda línea da nombre a los tokens en tus utilidades (`bg-ui-surface`, `text-ui-muted`, `bg-tone-3`), y todas ganan a los estilos de los componentes. Para los tonos crudos de Radix (`bg-crimson-3`), añade `@meekojs/ui/hues` y `@meekojs/ui/tailwind-hues.css`.

## Ejemplo mínimo

```html
<script lang="ts">
	const name = signal('')
</script>

<template>
	<UIField
		id="user-name"
		label="Nombre"
	>
		<snippet
			name="default"
			params="id, describedBy"
		>
			<UIInput
				bind:id="id"
				bind:describedBy="describedBy"
				model="name"
			/>
		</snippet>
	</UIField>
	<UIButton on:click="() => console.log(name.value)">Guardar</UIButton>
</template>
```

## Desarrollo

En una copia del [repositorio](https://github.com/meekojs/ui), `bun install` y `bun run dev` abren en `http://localhost:4180` un playground para probar cada componente con sus controles. Un componente nuevo necesita su demo en `playground/app/demos/<Nombre>.meeko`.

## Más información

- [Instalación](https://ui.meekojs.com/installation) y [temas](https://ui.meekojs.com/theming)
- [Todos los componentes](https://ui.meekojs.com/components)
- [Guía de Meeko UI](https://meekojs.com/docs/ui)

[Meeko]: https://meekojs.com
