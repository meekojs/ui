# Guía para migrar un componente a CSS puro

El porqué está en [css-puro.md](css-puro.md). Modelos ya hechos: `Button` y `Badge` (`Index.meeko`, `style.css`, `types.ts`) y sus pruebas.

## Pasos por componente

1. Lee su `theme.ts`, lo que importa de `theme/base/` y su plantilla.
2. Escribe `style.css`. Para no traducir de memoria: `mise exec -- node scripts/migration/css-of.mjs "clases de tailwind"` da el CSS exacto.
3. Cambia la plantilla: clases `ui-…`, `look()` y `theme.ui.<parte>`. Deja de importar `./theme`.
4. En `types.ts`, escribe las uniones a mano o con los tipos de `utils/look.ts`, y usa `UIPartProps<'base' | 'dot', { … }>` en vez de `UIThemeProps<typeof xTheme, …>`. No importes nada de `./theme`. Quita del JSDoc lo que hable de la receta o de Tailwind Merge.
5. `mise exec -- bun run generate`: `api.json` sólo puede cambiar en descripciones. Si se pierde un `default`, dilo en el JSDoc (`` `"md"` por defecto ``) o en el tercer argumento de `look()`.
6. Compara con lo publicado (abajo) hasta 0 diferencias.
7. Adapta sus pruebas.

**`theme.ts` no se borra ni se cambia**: su receta es pública y la usan componentes sin migrar. Se retiran todas al final. Tampoco se toca `types/config.ts`.

## Nombres

`ui-card` (raíz), `ui-card__header` (parte, igual que en `ui`, en kebab-case), `ui-card--padding-sm` (opción propia). **Una opción con valores lleva el nombre de su prop: `--<prop>-<valor>` (`ui-item--size-md`, `ui-steps--variant-dots`, `ui-table--layout-grid`), nunca `--md` ni `--dots` sueltos; una booleana, sólo el suyo (`ui-diff--wrap`).** `Item/Group` es `ui-item-group` y `Layout/Docs`, `ui-layout-docs`. Los de `internal/` usan las clases del componente al que sirven o las de una pieza. Los estados no tienen clase: `[aria-current]`, `[open]`, `:disabled`, `data-*` que ya exista.

La raíz lleva siempre `ui-component ui-<nombre>`, luego `look(…)`, luego sus opciones, y al final `theme.ui.base, theme.class`.

## El CSS

- Toda regla en `@layer ui.components { … }`. Lo que cambia a **otro** componente que va dentro, en `@layer ui.compose { … }` del mismo archivo.
- Las clases de eje ya pintan: `ui-variant-*` fondo, texto y borde; `ui-radius-*` el radio; `ui-size-*` sólo declara `--_size-height`, `--_size-padding` y `--_size-font`. Tu hoja va después en la cascada, así que **no fijes en el mismo elemento lo que ya fija su eje**: usa `border-width` y `border-style`, nunca `border`, `background` ni `font` como atajo.
- **Una sola clase de cada eje por elemento.** Sin Tailwind Merge, `tone-neutral tone-success` no se resuelve por orden de escritura: gana la última de la hoja. Un tono que cambia con el estado va por la prop (`color`) o por `look()`, nunca como otra clase. El comparador no ve esos estados (copiado, subiendo, fallido): míralos a mano.
- Sombra: nunca `box-shadow` en algo enfocable o con `elevation`; pon `--_elevation: …`. Un `ring-2` de Tailwind es `--_elevation: 0 0 0 2px var(--ui-surface)` si el elemento lleva `ui-elevation-*` o `ui-focus-ring`; si no, `box-shadow` directo.
- Foco: la clase `ui-focus-ring` (y `ui-focus-ring--inset` dentro de algo que recorta). Con una excepción propia, escribe la regla en tu hoja.
- `hover:` de Tailwind va en `@media (hover: hover)`. `rtl:` es `&:dir(rtl)`. `motion-reduce:` va al final, en `@media (prefers-reduced-motion: reduce)`.
- Una superficie de color: `surfaceClasses(variant, color)` de `utils/look.ts`.
- Piezas listas en `styles/shared/`: `ui-icon` (`--sm`, `--text`), `ui-spinner-ring`, `ui-chevron`, `ui-sr-only`, `ui-pending`, `ui-prose-block` (sustituye a `inProse`). Una pieza nueva para varios componentes: `styles/shared/<pieza>.css` en `@layer ui.pieces`, con `@import '../../styles/shared/<pieza>.css';` al principio del `style.css` de cada uno que la usa.
- Si reutilizas la clase de otro componente (`ui-button`, `ui-input`), empieza tu hoja con `@import '../Button/style.css';`: si no, el build la quita cuando la app no usa ese componente.
- Valores siempre de tokens: `var(--ui-space-3)`. Sin token exacto, `calc(var(--ui-space-1) * 4.5)`. Ningún color, tamaño o tiempo literal.
- Propiedades lógicas: `margin-inline-start`, `inset-inline-end`, `border-start-start-radius`.
- Un nivel de anidado, para estados y opciones del mismo elemento. Junta selectores con el mismo cuerpo; no repitas declaraciones que ya da una pieza.
- Quita lo que no hace nada: declaraciones que repiten el valor heredado o el del reset.
- Conserva cada `@supports` y cada valor de respaldo.
- Comentarios en inglés, sólo para el porqué. Una línea de cabecera por hoja.

## La trampa de la convivencia

Las utilidades de Tailwind (capa `utilities`) ganan a la capa `ui`. Un padre **sin migrar** puede ajustar a un hijo migrado; un padre **migrado** no puede ajustar a un hijo que aún usa receta. Si tu componente cambia a otro que no es tuyo y sigue con receta, no lo fuerces: escribe la regla en `ui.compose` y apúntalo en tu informe.

Una receta de otro componente que importa algo de tu `theme.ts` sigue funcionando porque ese archivo no cambia.

## Comparar

La referencia (lo publicado) está en http://localhost:4190. Arranca la tuya en segundo plano con tu puerto:

```sh
MEEKO_PORT=<puerto> mise exec -- node node_modules/@meekojs/meeko/dist/cli.js dev playground
mise exec -- node scripts/migration/compare.mjs Card Table --head http://localhost:<puerto> --limit 8
```

Compara también los componentes que contienen a los tuyos. Una diferencia sólo vale si es una mejora clara: anótala. El comparador sólo ve lo que enseña la demo: repasa a mano las ramas de la receta que la demo no abre (variantes compuestas, `has-[…]`, contenedores, impresión).

## Probar

`mise exec -- bun run build` y después `mise exec -- bun test --parallel --timeout 120000 tests/<archivo>.test.mjs`. Sin `--parallel` los archivos comparten proceso y se contaminan: verás fallos en cadena que no son tuyos. Siempre `tests/css-architecture.test.mjs` y `tests/tokens.test.mjs`, y las que mencionen tus componentes (`grep -l`).

- En el HTML se comprueba la clase nueva. El aspecto, en la hoja, con `tests/helpers/ui-sheets.mjs` (`sheetRules`, `styleOf`, `underApp`).
- Al cambiar una prueba, borra las tablas y auxiliares que dejen de usarse (ESLint los marca).
- Se conserva la intención de cada prueba. Ninguna se borra sin sustituta. Si una falla por un error del CSS, se arregla el CSS.
- Las e2e de tus componentes: `mise exec -- node --test tests/<archivo>.e2e.mjs`. Ejecuta las que toquen tus componentes.

Al final: `bun run check`, `bun run playground:check`, Prettier y ESLint sobre lo tocado.

- Tras un `:has()` con combinador, el sujeto lleva clase o etiqueta (`.a:has(> .b) > .c`): con `> :not(…)` o `> *`, Chromium recalcula toda la página al insertar un nodo.
