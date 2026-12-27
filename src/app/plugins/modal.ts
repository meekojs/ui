import { definePlugin } from '@meekojs/meeko/framework'
import { resolveComponent } from 'virtual:meeko-ui-components'

import type { ModalArgs, ModalResolver } from '../components/public/Modal/types'

import { installModalPlugin } from '../lib/overlay/useModal'

/**
 * Loads the component that `open()` asks for. `meeko build` leaves out of the browser the components of packages that
 * no code names, but the name of a modal may only be in the data of the app. Composing it here, with the same result,
 * is what makes the build keep every component that starts with `Modal`.
 */
const loadModal: ModalResolver = (...request) => {
	const [name, ...props] = request as [name: string, ...props: unknown[]]
	const composed = name.startsWith('Modal') ? `Modal${name.slice('Modal'.length)}` : name
	return resolveComponent(...([composed, ...props] as ModalArgs))
}

export default definePlugin((app) => installModalPlugin(app, loadModal))
