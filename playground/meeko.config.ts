import { defineMeekoConfig } from '@meekojs/meeko/framework'

// Local app to try the pieces: it is not published nor deployed. In `meeko dev` the module of @meekojs/ui compiles them
// from ../src, so editing one updates the page without restarting.
export default defineMeekoConfig({
	document: {
		head: {
			// The page takes the whole screen, and what is at its edges leaves room for the notch. With the keyboard open the page is shorter, so the footer of a dialog stays over it.
			meta: [{ content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content', name: 'viewport' }],
		},
		lang: 'es',
	},
	modules: ['@meekojs/icon', '@meekojs/ui'],
	// Those of the links of a sidebar, which are in their data and not in a template.
	icon: { include: ['lucide:layout-dashboard', 'lucide:message-circle', 'lucide:package', 'lucide:shopping-cart', 'lucide:store', 'lucide:tag', 'lucide:truck', 'lucide:user', 'lucide:users', 'lucide:zap'], size: '16px' },
	imports: { serverDirs: [] },
	server: { adapter: 'bun', port: 4180, secureDefaults: true },
	theme: true,
	// An app checks the pieces with its own options: with these here, none of them can break its check nor its build.
	// `noUnusedLocals` and `noUnusedParameters` are missing because what Meeko generates does not pass them.
	typescript: {
		compilerOptions: {
			noFallthroughCasesInSwitch: true,
			noImplicitOverride: true,
			noImplicitReturns: true,
			noPropertyAccessFromIndexSignature: true,
		},
	},
})
