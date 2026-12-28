/** `short` is with fewer letters than it asks for. */
export type RemoteSearchStatus = 'done' | 'error' | 'idle' | 'loading' | 'short'

export interface RemoteSearchState<Option> {
	/** There are others that did not come. */
	more: boolean
	/** Those to show, which while it loads are the previous ones. Without them, those from before searching. */
	options?: readonly Option[] | undefined
	status: RemoteSearchStatus
}

interface RemoteSearchOptions<Option> {
	/** How long after the last letter it asks. */
	delay?: number
	/** With fewer letters it does not ask. */
	minLength?: number
	onChange: (state: RemoteSearchState<Option>) => void
	/** Runs something later, and returns how to cancel it. */
	schedule?: (run: () => void, delay: number) => () => void
	search: (query: string, signal: AbortSignal) => PromiseLike<readonly Option[] | { more?: boolean; options: readonly Option[] }>
}

const later = (run: () => void, delay: number) => {
	const timer = setTimeout(run, delay)
	return () => clearTimeout(timer)
}

/** A search in the server as it is written: one request at a time, and never an old answer over a newer text. */
export const createRemoteSearch = <Option>({ delay = 250, minLength = 0, onChange, schedule = later, search }: RemoteSearchOptions<Option>) => {
	/** The text that waits or is being asked, that of what is shown, and the one that failed. */
	let waiting: string | undefined
	let answered: string | undefined
	let failed: string | undefined
	let shown: readonly Option[] | undefined
	let more = false
	let request: AbortController | undefined
	let cancel: (() => void) | undefined

	const show = (status: RemoteSearchStatus) => onChange({ more: status === 'done' && more, options: shown, status })

	const stop = () => {
		cancel?.()
		request?.abort()
		waiting = undefined
	}

	const ask = async (query: string) => {
		const { signal } = (request = new AbortController())
		let answer: Awaited<ReturnType<typeof search>> | undefined
		try {
			answer = await search(query, signal)
		} catch {
			// It is said below, where only what the search does is taken as its failure.
		}
		if (signal.aborted) return
		waiting = undefined
		if (!answer) {
			answered = undefined
			failed = query
			shown = []
			return show('error')
		}
		const found = 'options' in answer ? answer : { more: false, options: answer }
		answered = query
		more = found.more ?? false
		shown = found.options
		show('done')
	}

	return {
		/** Back to before searching. */
		reset: () => {
			stop()
			answered = undefined
			shown = undefined
			show('idle')
		},
		retry: () => {
			if (failed === undefined) return
			stop()
			waiting = failed
			show('loading')
			void ask(failed)
		},
		/** Without telling: for who is going away. */
		stop,
		write: (text: string) => {
			const query = text.trim()
			if (query === waiting) return
			stop()
			failed = undefined
			// The one that is shown is not asked again.
			if (query && query === answered) return show('done')
			if (!query || query.length < minLength) {
				answered = undefined
				shown = query ? [] : undefined
				return show(query ? 'short' : 'idle')
			}
			waiting = query
			show('loading')
			cancel = schedule(() => void ask(query), delay)
		},
	}
}
