export interface SaleRow {
	id: string
	/** `null` while it is written again. */
	amount: null | number
}

/** How each way to pay is called, and what to do with it. */
export const payWays = {
	card: { label: 'Tarjeta', note: 'Pasa la tarjeta por el terminal y confirma aquí cuando lo apruebe.' },
	cash: { label: 'Efectivo', note: '' },
	qr: { label: 'QR', note: 'Enseña el código de tu banco y confirma aquí cuando te llegue el pago.' },
} as const

export type PayWay = keyof typeof payWays

export const isPayWay = (way: string): way is PayWay => Object.hasOwn(payWays, way)

export interface Payment {
	change: number
	total: number
	way: PayWay
}

/** The notes that somebody rounds up to. */
const NOTES = [50, 100, 200]

/** What somebody is likely to pay with: exactly that, or the next round amounts. */
export const cashOptions = (total: number) => [...new Set([total, ...NOTES.map((note) => Math.ceil(total / note) * note)])].sort((one, other) => one - other)

/** What is given back, or what is missing when it is negative. To the cent, which is what there is. */
export const changeOf = (total: number, received: number) => Math.round((received - total) * 100) / 100
