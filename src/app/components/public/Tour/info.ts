import type { ComponentInfo } from '../../info'
import type { UITourProps } from './types'

export default {
	group: 'feedback',
	summary: 'Guided tour for onboarding: highlights elements of the page one by one with an anchored panel, skips the hidden ones, `storageKey` shows it once',
	/** `UITour`, desde `2.1`. */
	defaults: [],
} satisfies ComponentInfo<UITourProps>
