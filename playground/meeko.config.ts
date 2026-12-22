import { defineMeekoConfig } from '@meekojs/meeko/framework'

// Local app to try the components one by one: it is not published nor deployed. In `meeko dev` the module of
// @meekojs/ui compiles the components from ../src, so editing one updates the page without restarting.
export default defineMeekoConfig({
	modules: ['@meekojs/ui', '@meekojs/ui/editor'],
	theme: true,
	// Demos are components of the app so that `meeko check` type-checks them.
	components: { dirs: [{ path: 'app/demos', prefix: 'Demo' }] },
	server: { adapter: 'node', port: 4180 },
})
