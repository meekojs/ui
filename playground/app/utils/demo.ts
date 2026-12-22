import { createContext, inject, provide, type Signal } from '@meekojs/meeko'

/** What the stage gives its demos besides the values of the controls. */
export interface DemoHost {
	/** Adds an entry to the event log. */
	log: (name: string, detail?: unknown) => void
	/** A signal for a model of the component: it starts at its control, follows it and logs its changes. */
	model: <T>(name: string, initial: T) => Signal<T>
}

export interface DemoProps<Values> {
	/** The props of the controls, for `bind="props.values"` on the component. */
	values: Values
}

const demoHost = createContext<DemoHost>('playground.demo')

export const provideDemo = (host: DemoHost): void => provide(demoHost, host)

export const useDemo = (): DemoHost => inject(demoHost)
