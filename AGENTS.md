# @meekojs/ui

Componentes, temas y tokens de Meeko. Repositorio de un solo paquete publicado (el workspace sólo añade `playground/`, privado); antes vivía en el [monorepo de Meeko](https://github.com/meekojs/meeko), que sigue teniendo su documentación pública ([ui.meekojs.com](https://ui.meekojs.com)). Es la única fuente de diseño de las webs de Meeko: lo que les falte se añade aquí. El contrato visual está en [DESIGN.md](DESIGN.md); léelo antes de tocar estilos.

## Estructura

- `src/app/components/`: cada componente en su carpeta, con su `Index.meeko`, `style.css`, `types.ts`, `info.ts` y, si la necesita, `logic.ts`. La carpeta dice quién lo puede usar (ver [Dónde va un componente](#dónde-va-un-componente)).
- `src/app/styles/`: tokens, capas y hojas comunes; `shared/` lleva lo que comparten varios componentes.
- `src/app/lib/`: lógica que usan varios componentes, por tema (`theme`, `forms`, `overlay`, `navigation`, `dates`, `data`, `dom`), con sus composables. Busca ahí antes de escribir otra.
- `src/app/messages/`: los textos, uno por idioma (`es.ts`, `en.ts`), y `resolve.ts`, que elige los del documento.
- `src/app/plugins/` y `types/`: los plugins de la app y los tipos que comparten varios componentes.
- `src/module/`: lo que se ejecuta en Node al leer `meeko.config.ts`: los dos módulos (`ui.ts` y `editor.ts`), sus opciones, las fuentes, Tailwind y el recorte de estilos. `paths.ts` es el único que sabe dónde están `src/` y `dist/`.
- `src/index.ts`, `runtime.ts` y `editor.ts`: las entradas del paquete; sólo reexportan.
- `playground/`: app Meeko local para probar los componentes uno por uno; no se publica ni se despliega (ver [Playground](#playground)).
- `scripts/`: construcción de `dist/` (`build-package.mjs`, `copy-components.mjs`), generadores (`generate/`), la plantilla de `bun run new` (`new-component.ts`) y pruebas de navegador (`browser-tests.mjs`). `meeko-package.mjs` es el único sitio que sabe dónde están los archivos del `@meekojs/meeko` instalado.
- `tests/`: pruebas `node:test`; auxiliares en `tests/helpers/` y contratos de tipos en `tests/types/`.

### Dónde va un componente

| Carpeta                  | Qué lleva                                                                                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/`                | Los que registra el módulo principal: `public/Button` es `UIButton` y `public/Layout/Default`, `UILayoutDefault`.                                    |
| `optional/`              | Los públicos que registra un módulo aparte, con su propia hoja: `UIMarkdownEditor`.                                                                  |
| `shared/`                | Piezas que usan dos o más componentes, como `Icon`. La app no las ve.                                                                                |
| `<Componente>/internal/` | Las partes de un solo componente. Las de una familia van en la carpeta que la agrupa: `public/Blog/internal/` es de `UIBlogPosts` y `UIBlogArticle`. |

Un componente no vuelve a escribir lo que ya hace otro. Si existe, lo usa; si pesa demasiado, se separa su base. Si se repiten el HTML y el aspecto, la pieza es un componente de `shared/`; si sólo el aspecto, una clase de `styles/shared/`. Quien usa una pieza decide su sitio (posición, espacio, borde), no su aspecto. Un `<div>` que sólo coloca es de su componente. `tests/css-reuse.test.mjs` falla si dos hojas repiten un bloque.

Una pieza nace en el `internal/` de su componente y pasa a `shared/` cuando la necesita otro; si vuelve a tener un solo dueño, regresa. La lógica sigue la misma regla: nace en el `logic.ts` de su componente y pasa a `lib/` cuando la necesita otro. Una pieza de CSS, igual: nace en el `style.css` de su componente y pasa a `styles/shared/`. `tests/component-folders.test.mjs` falla si no se cumple.

### Quién importa a quién

Los componentes usan `lib/`, `messages/` y `types/`, y nunca al revés: de un componente, esas carpetas sólo toman tipos. `src/app` no importa Node, `src/module/` ni las entradas del paquete; `src/module/` sólo toma de la app mensajes y tipos; nadie importa `optional/`, salvo su entrada, ni un `info.ts`. Son reglas de `eslint.config.ts`, y `tests/import-rules.test.mjs` comprueba que cada una sigue fallando cuando debe.

### Añadir un componente

1. `bun run new Rating` crea `UIRating`: su carpeta en `public/`, su demo y su prueba, y ejecuta la generación, que lo registra. `bun run new Item/Badge` crea `UIItemBadge`, de la familia de `UIItem`.
2. Escribe lo que dice `TODO` en `info.ts` y `types.ts`: mientras quede alguno, `bun run generate:check` falla.
3. Tras cambiar props o `info.ts`, `bun run generate`. No hay que apuntarlo en ningún otro archivo.

`info.ts` dice lo que las fuentes no dicen, y no se publica: `group`, `summary` (una línea en inglés) y `defaults`, las props que admiten un valor de base en `ui.defaults`. Con la lista vacía admite sólo `class` y `ui`; sin ella, el componente no está en `ui.defaults`. El JSDoc de `defaults` es el de su clave. Lo que exporta un `types.ts` es público en `@meekojs/ui/runtime`, salvo lo que lleve `@internal`.

## Comandos

Requiere Bun 1.5.0 y Node.js 24+: Bun instala, construye, comprueba los tipos y ejecuta las pruebas unitarias; ESLint, Prettier, el CLI `meeko` y las pruebas de navegador usan Node.js.

- `bun install`, `bun run build`, `bun run check`, `bun run lint`, `bun run format:check`. Con `run`: `bun build` y `bun test` son órdenes propias de Bun, no los scripts.
- `bun run generate` escribe todo lo generado; `bun run generate:check` falla si algo no está al día.
- `bun run dev` abre el playground en `http://localhost:4180`; `bun run playground:check` comprueba sus tipos y `bun run playground:build` lo construye.
- `bun run test` construye y ejecuta `tests/*.test.mjs`; `bun run test:unit`, sin construir; `bun run test:e2e`, las de navegador.

## Reglas

- Lee el token `--ui-*` de uso y contextual (`--ui-foreground`, `--ui-border`), no un paso de la escala ni un valor suelto. Un color o un tamaño literal sólo entra en `tokens.css` y `palette.css`.
- El tema se resuelve con `data-theme` y los tokens: no escribas reglas por tema.
- Los componentes son CSS puro: ninguna utilidad de Tailwind en `src/`. Nombres de clase, capas y reglas de una hoja: [«Hojas y clases»](DESIGN.md#hojas-y-clases).
- Plataforma antes que JavaScript. Cada componente funciona con teclado, tiene nombre accesible y respeta `prefers-reduced-motion`.
- TypeScript, identificadores en inglés y JSDoc público en español. Los imports relativos en `src/` no llevan `.js`. No edites `dist/`.
- Versiones literales en `package.json`, sin catálogo. `@meekojs/meeko` es peer y devDependency: si usas algo nuevo del núcleo, sube el mínimo del peer. `core-main.yml` prueba cada día contra su `main`.
- Los avisos de Dependabot no leen `bun.lock`: `audit.yml` ejecuta cada día `bun audit` y falla con una vulnerabilidad alta o crítica.
- `overrides` lleva dos dependencias a su versión corregida mientras el paquete intermedio pida otra: `minimatch` 11, hasta subir a un `@meekojs/eslint-plugin` con `typescript-eslint` 8.73 o posterior, y `katex` 0.19, la de Crepe, hasta que `micromark-extension-math` la admita. No llegan a quien instala el paquete.
- Lo que cambie para quien instala el paquete lleva su entrada en `CHANGELOG.md`, bajo `## Sin publicar`.

## Archivos generados

Se versionan y los escribe `bun run generate`; no los edites a mano. Ejecútalo al añadir, quitar o cambiar un `info.ts`, props, snippets, eventos, modelos, exportaciones o la versión.

| Archivo                                                                               | Qué es                                                             |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `hues.css`, `tailwind-hues.css` y el gris alfa de `palette.css`, en `src/app/styles/` | Escalas de `@radix-ui/colors`.                                     |
| `src/app/lib/theme/icons.generated.ts`                                                | Los iconos de los componentes, de Lucide (`@iconify-json/lucide`). |
| `src/app/styles/component-sheets.css`                                                 | Importa la hoja de cada componente.                                |
| `src/app/types/components.generated.ts`                                               | Los tipos públicos de los componentes, que reexporta `runtime.ts`. |
| `src/app/types/defaults.generated.ts` y `src/module/default-props.generated.ts`       | Los tipos de `ui.defaults` y las props que valida el módulo.       |
| `since.json`                                                                          | Versión que añadió cada símbolo; la lee `meeko check` (MEEK153).   |
| `catalog.json`                                                                        | Una línea por entrada de `exports` y por componente, para agentes. |
| `api.json`                                                                            | API de cada componente, para el playground y la documentación.     |

Lo que las fuentes no dicen se escribe a mano: el grupo y el resumen de cada componente en su `info.ts`, y la descripción de cada entrada de `exports` en `scripts/generate/metadata.ts`. Un componente o una entrada sin su línea, una prop, un snippet o un evento sin JSDoc, o una parte sin su clase en la hoja, hacen fallar la generación.

`since.json` y `catalog.json` son su propia historia: cada símbolo conserva su versión y uno nuevo queda como `unreleased` hasta que sube la `version` de `package.json`, que se la pone. Por eso la subida de versión es lo último que entra antes de la etiqueta: lo que se añada después se marcaría como de la siguiente.

### Forma de `api.json`

`{ version, components: { UIButton: { … } } }`. Cada componente tiene:

- `group` y `summary` (en inglés), `since` y, si no lo registra el módulo principal, `module` (`"@meekojs/ui/editor"`).
- `props`: `{ name, type, description, default?, since?, required?, control, options?, shape? }`. `description` es el JSDoc, en español. `default` sale de `defineProps`; sin él, de lo que afirme el JSDoc (`` `"md"` por defecto ``) y, si no, del valor que la plantilla pasa a `look()`; lo que depende de otra prop no tiene `default`. `shape` es la forma corta de un array de objetos (`{value, label, disabled?}[]`).
- `models`: `{ name, type, default?, since?, control, options? }`. `name` es como se enlaza: `model` o `model:open`.
- `snippets` y `events`: `{ name, description, params, since? }`. Un nombre con `<…>` (`panel-<id>`, `<key>`) es uno por clave.
- `parts`: `{ name, class? }`, las partes que admite `ui`, que no sale en `props`, con su clase. `variables`: `{ name, default? }`, las `--ui-<componente>-*` que lee su hoja. `notes`: el JSDoc del tipo de sus props, con su apartado de accesibilidad. `attributes`: si los demás atributos llegan a la raíz.

`since` sólo aparece en un miembro posterior a su componente. `control` es con qué se edita el valor: `select` (con todos sus literales en `options`, que pueden ser textos, números o booleanos), `boolean`, `number`, `text` o `none`. Un tipo que admite texto, número o booleano además de otra cosa (`string | Date`) toma ese control, porque lo que escribe siempre vale; un parámetro de tipo, el de su restricción; y un único literal, `none`.

## Iconos

Un botón de sólo icono dentro de un componente es `shared/IconAction.meeko`: `<IconAction icon="close" bind:label="text.close" class="ui-modal__close" />`. El dueño sólo decide su sitio y, si hace falta, `--_action-size` o `--_action-hover`; si necesita una referencia al elemento, como `UIHeader`, escribe el `<button>` con la clase `ui-icon-action`. `UIIconButton` es el de la app: lleva las variantes y el tooltip de un botón.

Quién es una cuenta o una persona (imagen, nombre y segunda línea) es `shared/Identity.meeko`; el dueño pinta la fila y pasa las clases de sus partes en `classes`.

Una fila que se pulsa entera (un enlace lateral, una cuenta, una conversación) lleva la clase `ui-row` (`styles/shared/row.css`), y además `ui-row--nav` si es de una lista de enlaces o `ui-row--bar` si es de la barra de un sitio; el título de un grupo es `ui-row-title`, y la lista que se desplaza, `ui-scroll-list`. Es sólo CSS porque puede ser un `<a>`, un `<button>`, un `<summary>` o un `<div>`.

El botón que abre lo de un componente (el de `UIPopover`, cada menú de `UIMenubar` y el de `UICommandPalette`) lleva la clase `ui-trigger` (`styles/shared/trigger.css`): el dueño pone su relleno y sólo cambia lo que difiere, con `--_trigger-background`, `--_trigger-color`, `--_trigger-hover` y `--_trigger-open`. No es un `UIButton`: lo de dentro es de la app.

El título de una caja y su descripción son `shared/Heading.meeko`: el dueño fija el tamaño del título y el espacio de alrededor.

Los componentes pintan sus iconos con `shared/Icon.meeko` y el nombre: `<Icon name="close" />`; ninguno escribe su `<svg>` ni su trazo. Para añadir uno, apúntalo con su nombre en Lucide en `scripts/generate/icons.ts` y ejecuta `bun run generate`: los de `icons` son públicos (`UIIconName`), y los de un solo componente van en su propia lista. `<UIIcon>` de `@meekojs/icon` no sirve aquí: resuelve los nombres con el módulo y las colecciones de la app.

## Playground

- Cada componente tiene su página, con controles generados desde `api.json`, el estado en la URL y el código para copiar. `bun run dev` compila los componentes desde `src/`, así que un cambio se ve sin reiniciar.
- **Un componente nuevo necesita su demo**: `playground/app/demos/<Nombre>.meeko`, que reparte `props.values` sobre el componente y anota sus eventos con `useDemo()`. Los valores de partida y la forma del escenario van en `playground/app/utils/presets.ts`.
- El código que se copia sale de la demo (`playground/app/utils/code.ts`): `tests/playground-code.test.mjs` compila el de todos los componentes, y `tests/playground.e2e.mjs` los abre todos en el navegador.

## Pruebas

- Leen `dist/`: ejecuta antes `bun run build`. Después, `bun test tests/<archivo>.test.mjs --timeout 120000` (sin él, Bun corta cada prueba a los 5 s). Se escriben con `node:test` y también pasan con `node --test`, que es como las ejecuta `core-main.yml`. Ejecuta sólo las afectadas por el cambio.
- Al tocar una hoja, incluye `tests/tokens.test.mjs`, `tests/css-architecture.test.mjs`, `tests/css-usage.test.mjs` y `tests/css-reuse.test.mjs`: recorren todos los componentes. `css-usage` falla con lo que sobra: una hoja que nadie carga, una clase que nadie escribe, un valor que la prop no tiene, y un `@keyframes`, una variable o un `@import` sin uso. Una clase pensada para la app, que ningún componente escribe, va en su lista `ofTheApp`. Para comprobar qué pinta una clase, `sheetRules` y `styleOf` (`tests/helpers/ui-sheets.mjs`).
- Las de navegador (`tests/*.e2e.mjs`) usan el Chrome instalado o el de `MEEKO_CHROME_PATH`; con el de Playwright: `MEEKO_CHROME_PATH=$(node -p "require('playwright-core').chromium.executablePath()") node --test tests/<archivo>.e2e.mjs`.
- La CI las reparte por su duración (`scripts/browser-test-weights.json`). Para actualizarla, descarga los artefactos `durations-*` de una ejecución y pasa sus archivos a `node scripts/browser-tests.mjs --update-weights`.
- Las que abren también Firefox y WebKit se reparten como las demás, y cada fragmento de la CI los instala sólo si le toca alguna; en local se omiten los que falten.
- Las que recorren páginas de ejemplo usan `tests/fixtures/site/`, una web propia con una página por componente. `startDemo` (`tests/helpers/demo.mjs`) arranca una copia por prueba. Añade ahí sólo lo que la prueba necesite; sus textos van en español y sólo pasan por `app/locales/` si la prueba compara idiomas.
- Lo que un control cambia bajo el puntero lo comprueba la tabla de `tests/hover-states.e2e.mjs`, contra su token: un control o una pieza compartida con estado nuevo lleva ahí su caso.
- Las capturas de `color-visual.e2e.mjs` sólo se comparan en el Linux de la CI (`tests/helpers/visual-environment.mjs`). Si un cambio de aspecto es intencionado, descarga el artefacto `color-visual-*` de la ejecución fallida, revisa cada diferencia y sustituye la referencia por su `.actual.png`.

## Probar un cambio en la documentación antes de publicar

La documentación vive en [meekojs/meeko](https://github.com/meekojs/meeko) e instala `@meekojs/ui` desde npm. Para verla con tu copia, añade las líneas de abajo a los `overrides` del `package.json` de su raíz (con rutas absolutas), ejecuta allí `bun install` y `bun run build:packages`, y arranca la app con `meeko dev`. No subas ese cambio: deshazlo al terminar, junto con el de `bun.lock`.

**Enlace, para editar y ver.** `meeko dev` sirve `src/` directamente, sin construir; `meeko build` usa `dist/`, así que necesita `bun run build`. En Windows, los dos repositorios tienen que estar en el mismo disco.

```json
"@meekojs/ui": "link:/ruta/a/ui",
"@meekojs/meeko": "link:/ruta/a/ui/node_modules/@meekojs/meeko"
```

La segunda línea es obligatoria: sin ella hay dos copias del núcleo y la página falla con `Missing Meeko context`. A cambio, la web usa el `@meekojs/meeko` instalado aquí, no el de su repositorio.

**Tarball, para la comprobación final.** Es lo que publicaría npm, con el núcleo de aquel repositorio. Tras cada cambio, repite `bun pm pack` y, allí, `git checkout bun.lock` antes de `bun install`: con el lockfile anterior, Bun conserva el tarball viejo, incluso con `--force`.

```sh
bun pm pack --destination /ruta/temporal
```

```json
"@meekojs/ui": "file:/ruta/temporal/meekojs-ui-<versión>.tgz"
```

## Git

Conventional Commits en español e imperativo (`fix(select): corrige el foco`). Cada tarea termina con su PR en verde hacia `main`; no crees etiquetas de publicación ni apruebes la publicación en npm sin autorización de Diego. Las incidencias viven en [meekojs/meeko](https://github.com/meekojs/meeko/issues).

`main` exige el check `test`, y sólo un administrador crea etiquetas `v*`. Una etiqueta ejecuta `publish.yml`, que pasa toda la CI sobre ese commit antes de pedir la aprobación. Para ensayarlo sin publicar: `gh workflow run publish.yml --ref <rama>`; si la versión de `package.json` ya está en npm, el último paso lo avisa y termina en verde.
