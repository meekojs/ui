/** Aplana una intersección para que el editor muestre las props como un solo objeto. */
type Simplify<T> = { [K in keyof T]: T[K] } & {}

/** Las clases extra de las partes de un componente, en su prop `ui`: `{ base: '…', dot: '…' }`. */
export interface UIParts<P extends string> {
	readonly ui?: { [Part in P]?: string } | undefined
}

/**
 * Las props de un componente con la prop `ui` de sus partes. Cada parte se llama igual que su clase:
 * `header` es `ui-card__header`, y `base`, la raíz, `ui-card`.
 *
 * @example
 * ```ts
 * export type UIBadgeProps = UIPartProps<'base' | 'dot', { dot?: boolean; class?: string }>
 * ```
 */
export type UIPartProps<P extends string, Props> = Simplify<Props & UIParts<P>>
