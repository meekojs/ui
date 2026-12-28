import type { NumberRules } from './number'

import { clampNumber } from './number'

/** The size of the first pane, in percent, after dragging the bar this far over so many pixels. */
export const draggedSize = (size: number, distance: number, total: number, limits: NumberRules) => clampNumber(total > 0 ? size + (distance / total) * 100 : size, limits)

/** The CSS property that holds a remembered size before anything is painted. */
export const splitVariable = (key: string) => `--split-${key.replaceAll(/[^\w-]/g, '-')}`

/** A string inside a <script>: it cannot close it. */
const quote = (text: string) => JSON.stringify(text).replaceAll('<', '\\u003c')

/** For the head: the server does not know the remembered size, and this sets it before the first paint. */
export const storedSizeScript = (storageKey: string, variable: string) => `try{var s=JSON.parse(localStorage.getItem(${quote(storageKey)}));if(typeof s==='number')document.documentElement.style.setProperty(${quote(variable)},s+'%')}catch{}`
