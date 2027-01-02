import type { UIOption, UIOptionValue } from '../types/ui'
/** What was chosen, as a list. With only one, `''` can be an option too, such as «Todos». */
export const choicesOf = <T>(value: null | readonly T[] | T, multiple: boolean | undefined): readonly T[] => {
	if (Array.isArray(value)) return value as readonly T[]
	return multiple ? [] : [value as T]
}

/** How a value is written in the HTML, which only knows texts. */
export const textOfValue = (value: UIOptionValue) => String(value ?? '')

/** That of an option from its text in the HTML. If it is of none, it is that nothing is chosen. */
export const valueOfText = <T extends UIOptionValue>(options: readonly UIOption<T>[], text: string): T => {
	const option = options.find(({ value }) => textOfValue(value) === text)
	return option ? option.value : emptyValueOf(options)
}

/** That nothing is chosen: `null` among numbers, as in UINumberInput, and otherwise `''`. */
export const emptyValueOf = <T extends UIOptionValue>(options: readonly UIOption<T>[]) => (options.some(({ value }) => typeof value === 'number') ? null : '') as T

/** The options that were already chosen when the list was opened, to see them first, and the others. Each one in its order. */
export const splitChosen = <T extends UIOptionValue, Option extends UIOption<T>>(options: readonly (Option & UIOption<T>)[], pinned: readonly T[]) => ({
	chosen: options.filter((option) => pinned.includes(option.value)),
	others: options.filter((option) => !pinned.includes(option.value)),
})

export interface OptionGroup<Option> {
	isPinned: boolean
	items: readonly Option[]
	title: string | undefined
}

/** The options of a list under the title of their group, in their order. Those chosen when it was opened go first, without one. */
export const groupOptions = <T extends UIOptionValue, Option extends UIOption<T>>(options: readonly (Option & UIOption<T>)[], pinned: readonly T[] = []): OptionGroup<Option>[] => {
	const { chosen, others } = splitChosen<T, Option>(options, pinned)
	const titles = [...new Set(others.map((option) => option.group))]
	const titled = titles.map((title) => ({ isPinned: false, items: others.filter((option) => option.group === title), title }))
	return chosen.length > 0 ? [{ isPinned: true, items: chosen, title: undefined }, ...titled] : titled
}

/** It takes away an item that was there, or adds one that was not. */
export const toggleItem = <T>(items: readonly T[], item: T): readonly T[] => (items.includes(item) ? items.filter((other) => other !== item) : [...items, item])

/** Those from one to another, both included, whichever comes first. If the one it starts from is no longer there, only the other. */
export const itemsBetween = <T>(items: readonly T[], from: T, to: T): readonly T[] => {
	const [first, last] = [items.indexOf(from), items.indexOf(to)].sort((a, b) => a - b) as [number, number]
	return first < 0 ? [to] : items.slice(first, last + 1)
}

/** It adds all of some items, or takes them away, and leaves the others as they are. */
export const setItems = <T>(items: readonly T[], some: readonly T[], isIn: boolean): readonly T[] => [...items.filter((item) => !some.includes(item)), ...(isIn ? some : [])]
