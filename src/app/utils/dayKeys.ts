import type { KeyBinding } from '../composables/useKeydown'

import { addDays, startOfWeek } from './date'

/** The keys that every view of days has: the day before and the one after, and both ends of the week. */
export const dayKeys = (day: () => string, moveTo: (day: string) => void, locale: string): readonly KeyBinding[] => [
	{ handler: () => moveTo(addDays(day(), -1)), keys: ['ArrowLeft'] },
	{ handler: () => moveTo(addDays(day(), 1)), keys: ['ArrowRight'] },
	{ handler: () => moveTo(startOfWeek(day(), locale)), keys: ['Home'] },
	{ handler: () => moveTo(addDays(startOfWeek(day(), locale), 6)), keys: ['End'] },
]
