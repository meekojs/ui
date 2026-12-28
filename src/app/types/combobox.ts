import type { UIOption, UIOptionValue } from './ui'
/** What `UICombobox` asks to the server. With `signal`, the request is canceled once its answer is of no use. */
export type UIOptionSearch<T extends UIOptionValue = string> = (query: string, signal: AbortSignal) => PromiseLike<readonly UIOption<T>[] | UIFoundOptions<T>>

/** An answer that says it left some out. */
export interface UIFoundOptions<T extends UIOptionValue = string> {
	more?: boolean
	options: readonly UIOption<T>[]
}
