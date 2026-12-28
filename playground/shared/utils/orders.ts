import { addDays } from '@meekojs/ui/runtime'

import { type Client, sampleClients } from './clients'
import { sampleProducts } from './products'

export type OrderState = 'cancelled' | 'delivered' | 'pending' | 'sent'

export interface OrderLine {
	id: string
	amount: number
	name: string
	price: number
}

export interface Order {
	id: string
	/** Where it goes, which may not be where the client lives. */
	address: string
	client: Client
	/** `2026-12-27` */
	date: string
	lines: readonly OrderLine[]
	state: OrderState
}

/** How each one is called, with the color of its UIBadge, in the order they come. */
export const orderStates = {
	cancelled: { label: 'Cancelado', status: 'neutral' },
	delivered: { label: 'Entregado', status: 'success' },
	pending: { label: 'Pendiente', status: 'warning' },
	sent: { label: 'Enviado', status: 'info' },
} as const satisfies Record<OrderState, object>

const money = new Intl.NumberFormat('es', { useGrouping: true })

export const formatMoney = (value: number) => `Bs ${money.format(value)}`

export const orderTotal = ({ lines }: Pick<Order, 'lines'>) => lines.reduce((total, { amount, price }) => total + amount * price, 0)

/** What is said of some orders, such as those of a client. The cancelled ones are not money. */
export const summarizeOrders = (orders: readonly Pick<Order, 'date' | 'lines' | 'state'>[]) => ({
	count: orders.length,
	/** The day of the last one. */
	last:
		orders
			.map(({ date }) => date)
			.sort()
			.at(-1) ?? null,
	total: orders.filter(({ state }) => state !== 'cancelled').reduce((total, order) => total + orderTotal(order), 0),
})

/** Some to try the screens. In their place goes what asks for them to the database, in `server`. They have the first products, this many of each one. */
const sampleLines = [4, 1, 2, 1].map((amount, place): OrderLine => {
	const { id, name, price } = sampleProducts[place]!
	return { id, amount, name, price }
})

/** The first client orders the most, and the last one has not ordered anything yet. */
const clientOf = (index: number) => sampleClients[index % 3 === 0 ? 0 : 1 + (index % (sampleClients.length - 2))]!

export const sampleOrders: Order[] = Array.from({ length: 48 }, (_, index) => ({
	id: String(1042 - index),
	address: clientOf(index).address,
	client: clientOf(index),
	date: addDays('2026-12-27', -Math.floor(index / 2)),
	lines: sampleLines.filter((_product, place) => place === index % 4 || (place === 0 && index % 3 === 0)),
	state: index < 4 ? 'pending' : index < 10 ? 'sent' : index % 9 === 0 ? 'cancelled' : 'delivered',
}))
