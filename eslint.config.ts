import { defineEslint } from '@meekojs/eslint-plugin'
import globals from 'globals'

/** A pattern of `no-restricted-imports`: `allowTypeImports` lets the types through. */
type ImportPattern = { message: string; allowTypeImports?: boolean } & ({ group: string[] } | { regex: string })

/** What no source of the package can import, with what its folder adds: a rule of ESLint replaces the previous one for a file, it does not add to it. */
const restrictedImports = (...patterns: ImportPattern[]): [severity: 'error', options: { patterns: ImportPattern[] }] => [
	'error',
	{
		patterns: [
			{
				group: ['./*.js', './**/*.js', '../*.js', '../**/*.js'],
				message: 'Use extensionless relative imports in TypeScript source; the build adds ESM extensions.',
			},
			{
				group: ['@meekojs/ui', '@meekojs/ui/*'],
				message: 'The package does not import itself: use the relative path.',
			},
			{
				// `./internal/` and `../internal/` (`Blog/Posts` with `Blog/internal`) are of the own family.
				regex: '^\\.{1,2}/.*\\w/internal/',
				message: 'What is in internal/ belongs to its component. If another one needs it, move it to components/shared/.',
			},
			{
				regex: '^\\.\\./.*\\w/logic$',
				message: 'logic.ts belongs to its component. If another one needs it, move it to app/lib/.',
			},
			{
				// `../../info`, the type of all of them, is the one that an info.ts imports.
				regex: '^\\.{1,2}/(?:.*\\w/)?info$',
				message: 'info.ts is only for `bun run generate`: it is not published.',
			},
			...patterns,
		],
	},
]

/** What runs in the browser and in SSR cannot import. */
const appImports: ImportPattern[] = [
	{
		regex: '^node:|^(?:\\.\\./)+(?:module/|(?:index|runtime|editor)$)',
		message: 'src/app runs in the browser: src/module is for Node, and the entries of the package only export.',
	},
	{
		regex: '/optional/',
		message: 'An optional component has its own module and its own dependencies: nothing else can import it.',
	},
]

export default defineEslint(
	{
		unusedImports: true,
		rules: {
			'meeko/order-macros': 'error',
			'meeko/padding-line-between-macros': 'error',
			'meeko/order-sections': 'error',
			'meeko/prefer-static-bindings': 'error',
			'meeko/attributes-order': 'error',
			'meeko/html-self-closing': 'error',
			'meeko/button-has-type': 'error',
			// Only imports are kept in order: the rest of the preset would reorder code whose order has a meaning.
			'perfectionist/sort-imports': 'error',
			'perfectionist/sort-named-imports': 'error',
			'@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports', fixStyle: 'separate-type-imports' }],
		},
		ignores: ['**/dist/**', '**/node_modules/**', '**/.meeko/**', '.claude/**', '.codex/**', '.worktrees/**', '.serena/**', '**/*.generated.ts', '**/*.d.meeko.ts', 'tests/fixtures/markdown/**'],
	},
	{
		// No `files`: these rules hold for every linted file, TypeScript, .meeko and plain JavaScript alike.
		name: 'meeko-ui/defaults',
		linterOptions: {
			// Stale eslint-disable comments fail, so every exception stays justified.
			reportUnusedDisableDirectives: 'error',
		},
		rules: {
			// Unused bindings are errors, but a leading underscore marks a deliberately ignored one
			// (callback parameters required by a signature, destructured rest siblings, catch bindings).
			'unused-imports/no-unused-vars': [
				'error',
				{
					argsIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_',
					destructuredArrayIgnorePattern: '^_',
					ignoreRestSiblings: true,
				},
			],
			// Tests and servers declare `let child` before the cleanup callback that closes it and assign it
			// later; a `const` there would throw in the temporal dead zone if the cleanup runs first.
			'prefer-const': ['error', { ignoreReadBeforeAssign: true }],
			// Sanitizers and validators match control characters on purpose (`[\x00-\x1f]`).
			'no-control-regex': 'off',
			'no-console': ['error', { allow: ['warn', 'error'] }],
		},
	},
	{
		// typescript-eslint only registers its plugin for these files, so its rules cannot go above.
		name: 'meeko-ui/typescript',
		files: ['**/*.{ts,tsx,mts,cts,meeko}'],
		rules: {
			// Empty interfaces are augmentation points for applications; an empty object type anywhere else is still an error.
			'@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'always' }],
		},
	},
	{
		// The templates paint with the colors of the context (`ui-*`) and the tone of the element (`tone-*`),
		// so that a control looks right on the page, on a colored surface and in the dark theme.
		name: 'meeko-ui/sources',
		files: ['src/**/*.{ts,meeko}'],
		rules: {
			'meeko/ui-color-tokens': 'error',
			'no-restricted-imports': restrictedImports(),
		},
	},
	{
		name: 'meeko-ui/app',
		files: ['src/app/**/*.{ts,meeko}'],
		rules: { 'no-restricted-imports': restrictedImports(...appImports) },
	},
	{
		// The components use these folders, not the other way round.
		name: 'meeko-ui/below-components',
		files: ['src/app/{lib,messages,types}/**/*.ts'],
		rules: {
			'no-restricted-imports': restrictedImports(...appImports, {
				regex: '/components/',
				allowTypeImports: true,
				message: 'The components use this folder, not the other way round: only their types can be imported here.',
			}),
		},
	},
	{
		name: 'meeko-ui/module',
		files: ['src/module/**/*.ts'],
		rules: {
			'no-restricted-imports': restrictedImports({
				regex: '/app/(?!messages/|types/)',
				message: 'The module runs in Node, when it reads meeko.config.ts: from the app it only takes messages and types.',
			}),
		},
	},
	{
		name: 'meeko-ui/templates',
		files: ['**/*.meeko'],
		rules: { 'meeko/no-autofocus': 'error' },
	},
	{
		// One-line templates whose rendered markup, attribute order included, is a contract: the tests match their
		// SSR output. Template comments cannot carry ESLint directives, so the exception lives here.
		name: 'meeko-ui/markup-contract-templates',
		files: ['src/app/components/public/{Popover,Select,ThemeToggle}/Index.meeko'],
		rules: { 'meeko/attributes-order': 'off' },
	},
	{
		// The implementation that sets the context of a modal. This exception is not part of the preset consumers get.
		name: 'meeko-ui/internal-composable-context',
		files: ['src/app/lib/overlay/useModal.ts'],
		rules: { 'meeko/rules-of-composables': 'off' },
	},
	{
		// Tests create synthetic component contexts inside node:test callbacks.
		name: 'meeko-ui/tests',
		files: ['tests/**'],
		rules: { 'meeko/rules-of-composables': 'off' },
	},
	{
		name: 'meeko-ui/scripts',
		files: ['scripts/**'],
		rules: { 'no-console': 'off' },
	},
	{
		// Only JavaScript files need the globals: typescript-eslint turns `no-undef` off for TypeScript and .meeko.
		name: 'meeko-ui/node',
		files: ['**/*.mjs'],
		languageOptions: { globals: { ...globals.node } },
	},
)
