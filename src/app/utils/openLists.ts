import { findDeep } from './findDeep'

/** Those that Escape closes. The property says what each one is: `auto` also without a value, and `manual` with one that the browser does not know. */
export const openPopovers = (root: ParentNode) => findDeep<HTMLElement>(root, '[popover]:popover-open').filter((element) => element.popover !== 'manual')

/** All that Escape closes but the dialogs, in the whole page. What a `<select>` or a date open is not a popover, and `:is()` skips what a browser does not know. */
export const openLists = () => [...findDeep<HTMLElement>(document, ':is(select:open, input:open)'), ...openPopovers(document)]
