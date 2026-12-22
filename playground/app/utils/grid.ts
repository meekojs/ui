import type { Control } from './controls'
import type { PresetValue } from './presets'

export interface Axis {
	readonly name: string
	readonly options: readonly PresetValue[]
}

/** The select props that change the look, the ones worth comparing side by side. */
const gridProps = ['variant', 'color', 'size']

export const gridAxes = (controls: readonly Control[]): readonly Axis[] => gridProps.flatMap((name) => controls.filter((control) => control.name === name && !control.model && control.kind === 'select'))
