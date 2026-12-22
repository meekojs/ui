import type { Component } from '@meekojs/meeko'

import type { DemoProps } from './demo'

type Demo = Component<DemoProps<Record<string, unknown>>>

const byName = <Value>(modules: Record<string, unknown>): Readonly<Record<string, Value>> => Object.fromEntries(Object.entries(modules).map(([path, value]) => [path.slice(path.lastIndexOf('/') + 1, -'.meeko'.length), value as Value]))

/** The demo of each component, by its name without `UI`. Imported at once so that the server renders any of them. */
export const demos = byName<Demo>(import.meta.glob('../demos/*.meeko', { eager: true }))
