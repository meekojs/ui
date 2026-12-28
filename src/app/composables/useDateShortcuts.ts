import type { UIDateShortcut } from '../types/ui'

import { addDays, addMonths, endOfMonth, startOfMonth } from '../utils/date'
import { useUIMessages } from './useUIMessages'
/** The ranges that are chosen most, for the `shortcuts` of a UIDateInput with `mode="range"`. */
export const useDateShortcuts = (): readonly UIDateShortcut[] => {
	const { dateShortcuts } = useUIMessages().messages
	return [
		{ label: dateShortcuts.today, value: (today) => `${today}/${today}` },
		{ label: dateShortcuts.last7Days, value: (today) => `${addDays(today, -6)}/${today}` },
		{ label: dateShortcuts.last30Days, value: (today) => `${addDays(today, -29)}/${today}` },
		{ label: dateShortcuts.thisMonth, value: (today) => `${startOfMonth(today)}/${endOfMonth(today)}` },
		{ label: dateShortcuts.lastMonth, value: (today) => `${startOfMonth(addMonths(today, -1))}/${endOfMonth(addMonths(today, -1))}` },
		{ label: dateShortcuts.thisYear, value: (today) => `${today.slice(0, 4)}-01-01/${today.slice(0, 4)}-12-31` },
	]
}
