import { defineEslint } from '@meekojs/eslint-plugin'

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
			...patterns,
		],
	},
]

/** What runs in the browser and in SSR cannot import. */
const appImports: ImportPattern[] = [
	{
		regex: '^node:|^(?:\\.\\./)+(?:module/|(?:index|runtime)$)',
		message: 'src/app runs in the browser: src/module is for Node, and the entries of the package only export.',
	},
]

/** Unused bindings are errors, but a leading underscore marks a deliberately ignored one: callback parameters required by a signature, catch bindings. */
const unusedVars: [severity: 'error', options: Record<string, boolean | string>] = ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_', ignoreRestSiblings: true }]

export default defineEslint(
	{
		// Its rule reports the parameters of a function type as unused (meekojs/meeko#955): `unusedVars` goes to the rules it replaces.
		unusedImports: false,
		rules: {
			// Only imports are kept in order: the rest of the preset would reorder code whose order has a meaning.
			'perfectionist/sort-exports': 'off',
			'perfectionist/sort-heritage-clauses': 'off',
			'perfectionist/sort-interfaces': 'off',
			'perfectionist/sort-intersection-types': 'off',
			'perfectionist/sort-named-exports': 'off',
			'perfectionist/sort-object-types': 'off',
			'perfectionist/sort-objects': 'off',
			'perfectionist/sort-union-types': 'off',
		},
		ignores: ['**/dist/**', '**/node_modules/**', '**/.meeko/**', '.claude/**', '.codex/**', '.worktrees/**', '.serena/**', '**/*.generated.ts', '**/*.d.meeko.ts'],
	},
	{
		// No `files`: these rules hold for every linted file, TypeScript, .meeko and plain JavaScript alike.
		name: 'meeko-ui/defaults',
		rules: {
			// They are for the classes of Tailwind and for the colors of the 4.x, which this version does not have.
			'meeko/no-unknown-theme-color': 'off',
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
			// The build drops an `import` that only declares a virtual module: the reference is what stays out of the declarations.
			'@typescript-eslint/triple-slash-reference': 'off',
			// Empty interfaces are augmentation points for applications; an empty object type anywhere else is still an error.
			'@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'always' }],
			'@typescript-eslint/no-unused-vars': unusedVars,
		},
	},
	{
		name: 'meeko-ui/sources',
		files: ['src/**/*.{ts,meeko}'],
		rules: {
			// The classes are of the sheets of the package, not of Tailwind: `tests/css-usage.test.mjs` checks that each one exists.
			'meeko/no-dynamic-class': 'off',
			'no-restricted-imports': restrictedImports(),
		},
	},
	{
		name: 'meeko-ui/app',
		files: ['src/app/**/*.{ts,meeko}'],
		rules: { 'no-restricted-imports': restrictedImports(...appImports) },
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
		name: 'meeko-ui/scripts',
		files: ['scripts/**', 'playground/**'],
		rules: { 'no-console': 'off' },
	},
	{
		name: 'meeko-ui/javascript',
		files: ['**/*.mjs'],
		rules: { 'no-unused-vars': unusedVars },
	},
)
