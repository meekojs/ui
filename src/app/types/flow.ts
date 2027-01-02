/** Where something of `UIFlowCanvas` is, and how big, in the units of the canvas: pixels, seen at its real size. */
export interface UIFlowBox {
	height: number
	width: number
	/** From the left and from the top. They can be negative. */
	x: number
	y: number
}

/** One of the cards of `UIFlowCanvas`. It can have whatever else its snippet paints. */
export interface UIFlowCard extends UIFlowBox {
	id: string
	/** What it is called, also for a screen reader. */
	label: string
}

/** A line from one card to another. */
export interface UIFlowLink {
	id: string
	from: string
	/** What is read on it, such as `Si paga`. */
	label?: string | undefined
	to: string
}

/** Where a card that was moved is now. */
export type UIFlowPosition = Pick<UIFlowCard, 'id' | 'x' | 'y'>
