# @meekojs/ui

Componentes, temas y tokens de Meeko. Repositorio de un solo paquete publicado (el workspace sólo añade `playground/`, privado); antes vivía en el [monorepo de Meeko](https://github.com/meekojs/meeko), que sigue teniendo su documentación pública ([ui.meekojs.com](https://ui.meekojs.com)). Es la única fuente de diseño de las webs de Meeko: lo que les falte se añade aquí. El contrato visual está en [DESIGN.md](DESIGN.md); léelo antes de tocar estilos.

## Estructura

- `src/app/components/`: las piezas públicas, un archivo cada una (`UIButton.meeko`). En `internal/`, las partes que una app no ve.
- `src/app/composables/` y `src/app/utils/`: la lógica que comparten. Busca ahí antes de escribir otra.
- `src/app/styles/`: `tokens/` (colores, letra y medidas), `utilities/` (lo que se elige con un atributo y vale para cualquiera) y `components/` (sólo lo propio de cada pieza). `ui.css` las importa en orden.
- `src/app/messages/`: los textos, uno por idioma. `es.ts` está completo; lo que falte en otro se lee de él.
- `src/app/types/` y `src/app/flags/`: los tipos que comparten las piezas y las banderas.
- `src/module/`: lo que se ejecuta en Node al leer `meeko.config.ts`: el módulo (`ui.ts`), sus opciones y las fuentes. `paths.ts` es el único que sabe dónde están `src/` y `dist/`.
- `src/index.ts` y `src/runtime.ts`: las entradas del paquete; sólo reexportan.
- `playground/`: una app con una página por pieza y pantallas enteras para copiar. No se publica ni se despliega.
- `scripts/`: las declaraciones de las piezas (`declare-components.mjs`), que `tsc` necesita antes de que `meeko build-module` construya `dist/`; los generadores (`generate/`) y los archivos del Design System (`design-system/`). `meeko-package.mjs` es el único sitio que sabe dónde están los archivos del `@meekojs/meeko` instalado.
- `tests/`: `*.test.ts` prueba las funciones; `*.test.mjs`, el paquete construido; `pages.e2e.mjs`, el playground en un navegador.

## Quién importa a quién

`src/app` no importa Node, `src/module/` ni las entradas del paquete; `src/module/` sólo toma de la app mensajes y tipos. Un `.ts` que use los tipos de una pieza no puede ser importado por ella: sus declaraciones quedarían en círculo. Las reglas están en `eslint.config.ts`, y `tests/import-rules.test.mjs` comprueba que cada una sigue fallando cuando debe.

## Añadir una pieza

1. Su archivo en `src/app/components/` y, si necesita aspecto propio, su hoja en `src/app/styles/components/`, con su `@import` en `ui.css`.
2. Su grupo y su resumen, en inglés, en `scripts/generate/metadata.ts`, y las clases que una app puede nombrar, en `scripts/generate/classes.ts`.
3. Su página en `playground/app/pages/`, con todos sus ejemplos y estados.
4. `bun run generate`.
5. Si se usa para diseñar pantallas, su ficha en `scripts/design-system/pieces.ts`.

## Comandos

Requiere Bun 1.5.0 y Node.js 24+: Bun instala, construye, comprueba los tipos y ejecuta las pruebas; ESLint, Prettier y el CLI `meeko` usan Node.js.

- `bun install`, `bun run build`, `bun run check`, `bun run lint`, `bun run format:check`. Con `run`: `bun build` y `bun test` son órdenes propias de Bun, no los scripts.
- `bun run generate` escribe todo lo generado; `bun run generate:check` falla si algo no está al día.
- `bun run dev` abre el playground en `http://localhost:4180` y compila las piezas desde `src/`; `bun run playground:check` comprueba sus tipos y `bun run playground:build` lo construye.
- `bun run test` construye y ejecuta las pruebas; `bun run test:unit`, sin construir; `bun run test:e2e`, la de navegador.
- `bun run design-system` escribe los archivos del Design System; con nombres (`bun run design-system UIMenu`), sólo esas fichas.

## Reglas

- El aspecto lo decide [DESIGN.md](DESIGN.md). Léelo antes de tocar una hoja.
- CSS puro: ninguna utilidad de Tailwind.
- Plataforma antes que JavaScript. Cada pieza funciona con teclado, tiene nombre accesible y respeta `prefers-reduced-motion`.
- Una pieza importa todo lo que usa, también lo que una app tendría sin importar: el paquete no puede contar con ello.
- Archivos en camelCase; las piezas, en PascalCase. TypeScript, identificadores y comentarios en inglés; el JSDoc de las opciones del módulo, en español. Los imports relativos en `src/` no llevan extensión, salvo los de un `.meeko`. No edites `dist/`.
- Ninguna pieza escribe un texto suelto: van en `messages/`, y `tests/texts.test.ts` lo comprueba.
- Versiones literales en `package.json`, sin catálogo. `@meekojs/meeko` es peer y devDependency: si usas algo nuevo del núcleo, sube el mínimo del peer. `core-main.yml` prueba cada día contra su `main`.
- Los avisos de Dependabot no leen `bun.lock`: `audit.yml` ejecuta cada día `bun audit` y falla con una vulnerabilidad alta o crítica.
- Lo que cambie para quien instala el paquete lleva su entrada en `CHANGELOG.md`, bajo `## Sin publicar`.
- Los ejemplos del playground usan datos inventados: el repositorio es público.

## Archivos generados

Se versionan y los escribe `bun run generate`; no los edites a mano. Ejecútalo al cambiar props, snippets, eventos, modelos, exportaciones, iconos o la versión.

| Archivo                                 | Qué es                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| `src/app/utils/icons.generated.ts`      | El dibujo de cada icono que nombra una pieza, de Lucide (`@iconify-json/lucide`). |
| `src/app/types/components.generated.ts` | Los tipos públicos de las piezas (`UIButtonProps`), que reexporta `runtime.ts`.   |
| `since.json`                            | Versión que añadió cada símbolo; la lee `meeko check` (MEEK153).                  |
| `catalog.json`                          | Una línea por entrada de `exports` y por pieza, para agentes.                     |
| `api.json`                              | API de cada pieza, para la documentación.                                         |

`since.json` y `catalog.json` son su propia historia: cada símbolo conserva su versión y uno nuevo queda como `unreleased` hasta que sube la `version` de `package.json`, que se la pone. Por eso la subida de versión es lo último que entra antes de la etiqueta: lo que se añada después se marcaría como de la siguiente.

### Forma de `api.json`

`{ version, utilities, components: { UIButton: { … } } }`. `utilities` son las clases que una app escribe en su propio HTML, con lo que hace cada una. Lo demás sale de las declaraciones que escribe `meeko types`. Cada pieza tiene:

- `group`, `summary` y `since`; `notes`, el comentario que abre su script. Todo en inglés.
- `attributes: true` si admite además los atributos de su elemento de HTML, que no salen en `props`.
- `classes`: las clases que una app puede nombrar en su hoja, por parte: `root`, el nombre de la prop o el snippet que muestra, o uno de `ownParts` si la pinta la pieza por su cuenta. Falta si no tiene.
- `props`: `{ name, type, description?, default?, required?, since? }`.
- `models`: `{ name, type, since? }`. `name` es como se enlaza: `model` o `model:page`.
- `snippets` y `events`: `{ name, description?, params, since? }`.

`since` sólo aparece en un miembro posterior a su pieza.

## Design System

`bun run design-system` escribe en `.meeko/design-system/project`, que no se versiona, lo que necesita una herramienta de diseño: los tokens en claro y en oscuro, la hoja construida, las fuentes, los tipos y una ficha por pieza, con el HTML que tiene en el playground. Usa el Chrome instalado o el de `MEEKO_CHROME_PATH`.

- Lo escrito a mano está en `scripts/design-system/`: las fichas, con sus secciones y sus reglas, en `pieces.ts`; para qué es cada color, en `tokens.ts`; y la presentación, en `overview.md`. Lo demás sale de las fuentes y de `api.json`.
- Ejecútalo tras cambiar un token, una hoja, una pieza con ficha o su página del playground. Sin cambios escribe siempre lo mismo, salvo el commit: lo que cambie es lo que hay que actualizar.
- Falla si una ficha da un error, no cabe en su ancho o pasa de 256 KB. `tests/designSystem.test.ts` comprueba en la CI que sus piezas, secciones y colores existen.
- Mira cada ficha en `.meeko/design-system/shots`, en claro y en oscuro.

## Iconos

Una pieza pinta los suyos con `<Icon name="lucide:check" />`, de `components/internal/Icon.meeko`: `bun run generate` busca los nombres en el código y guarda sus dibujos. Así una app no instala ninguna colección. La etiqueta no puede llamarse `UIIcon`: `@meekojs/icon` la transformaría en la de la app. Los que la app elige por datos, como los de `UINavList`, salen de su `icon.include`.

## Pruebas

- Las `*.test.mjs` leen `dist/`: ejecuta antes `bun run build`. Todas se escriben con `node:test`. `core-main.yml` pasa las `*.test.mjs` también con `node --test`. Ejecuta sólo las afectadas por el cambio.
- La de navegador usa el Chrome instalado o el de `MEEKO_CHROME_PATH`; `MEEKO_BROWSER=firefox` o `webkit` cambia el motor, y la CI pasa los tres. Recorre todas las páginas del playground, en escritorio y en teléfono, y falla con un error en la consola, una petición fallida o una página más ancha que la pantalla.
- Que algo se vea bien no lo comprueba ninguna: abre la página en claro, en oscuro y en un teléfono.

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

Conventional Commits en español e imperativo (`fix(select): corrige el foco`). Cada tarea termina con su PR en verde hacia `main`; no crees etiquetas de publicación ni apruebes la publicación en npm sin autorización de Diego. Las incidencias de este paquete viven [aquí](https://github.com/meekojs/ui/issues) y las del núcleo, en [meekojs/meeko](https://github.com/meekojs/meeko/issues); todas se planifican en el tablero «MeekoJS» con el skill `meeko-feedback`.

`main` exige el check `test`, y sólo un administrador crea etiquetas `v*`. Una etiqueta ejecuta `publish.yml`, que pasa toda la CI sobre ese commit antes de pedir la aprobación. Para ensayarlo sin publicar: `gh workflow run publish.yml --ref <rama>`; si la versión de `package.json` ya está en npm, el último paso lo avisa y termina en verde.
