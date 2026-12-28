/**
 * What goes between the numbers is only put while they are added at the end. In a text that is corrected in the middle, it
 * would move the numbers to another place, and the cursor to the end.
 */
export const maskAdded = (mask: (text: string) => string, before: string, next: string) => (next.length > before.length && next.startsWith(before) ? mask(next) : next)
