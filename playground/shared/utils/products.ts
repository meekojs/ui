/** One that is already in the server. */
export interface ProductPhoto {
	name: string
	/** In bytes. */
	size: number
	/** Such as `image/png`. */
	type: string
	url: string
}

export const isProductPhoto = (item: unknown): item is ProductPhoto => {
	if (typeof item !== 'object' || item === null) return false
	const { name, size, type, url } = item as Record<string, unknown>
	return typeof size === 'number' && [name, type, url].every((text) => typeof text === 'string')
}

export interface Product {
	id: string
	about: string
	name: string
	/** The first one is the one of the catalog. */
	photos: readonly ProductPhoto[]
	price: number
	/** How many are left. `null` is what is made when it is ordered: it does not run out. */
	stock: null | number
}

export type StockState = 'in' | 'low' | 'order' | 'out'

/** With this many or fewer, it is time to make more. */
const LOW_STOCK = 3

/** How each one is called, with the color of its UIBadge. */
export const stockStates = {
	in: { label: 'Con existencias', status: 'success' },
	low: { label: 'Quedan pocas', status: 'warning' },
	order: { label: 'Por encargo', status: 'neutral' },
	out: { label: 'Agotado', status: 'danger' },
} as const satisfies Record<StockState, object>

export const stockState = (stock: null | number): StockState => {
	if (stock === null) return 'order'
	if (stock <= 0) return 'out'
	return stock <= LOW_STOCK ? 'low' : 'in'
}

/** The most that are sold at once. */
export const MAX_AMOUNT = 999

/** How many of it can be sold: no more than there are. */
export const mostOf = ({ stock }: Pick<Product, 'stock'>) => Math.min(Math.max(stock ?? MAX_AMOUNT, 0), MAX_AMOUNT)

/** With how many there are, when it matters. */
export const describeStock = (stock: null | number) => {
	const state = stockState(stock)
	if (state === 'in') return `${stock} disponibles`
	if (state === 'low') return stock === 1 ? 'Queda 1' : `Quedan ${stock}`
	return stockStates[state].label
}

const photosOf = (...names: string[]) => names.map((name) => ({ name: `${name}.svg`, size: 1200, type: 'image/svg+xml', url: `/products/${name}.svg` }))

/** Some to try the screens. In their place goes what asks for them to the database, in `server`. */
export const sampleProducts: Product[] = [
	{ id: 'chair', about: 'De roble macizo, con el asiento curvado.', name: 'Silla de roble', photos: photosOf('silla'), price: 900, stock: 24 },
	{ id: 'table', about: 'De 180 × 90 cm. Se entrega montada.', name: 'Mesa para seis personas', photos: photosOf('mesa', 'mesa-comedor', 'mesa-detalle'), price: 3200, stock: 2 },
	{ id: 'shelf', about: 'Aguanta 30 kg en cada balda.', name: 'Estantería de tres baldas', photos: photosOf('estanteria'), price: 1800, stock: 9 },
	{ id: 'fix', about: 'Cola, guías y tiradores nuevos.', name: 'Reparación de un cajón', photos: [], price: 250, stock: null },
	{ id: 'stool', about: 'De 45 cm de alto.', name: 'Taburete bajo', photos: photosOf('taburete'), price: 420, stock: 0 },
	{ id: 'bench', about: 'Para la entrada o los pies de la cama.', name: 'Banco con cojín', photos: photosOf('banco'), price: 1350, stock: 6 },
	{ id: 'dresser', about: 'Tres cajones con cierre suave.', name: 'Cómoda de tres cajones', photos: photosOf('comoda'), price: 2900, stock: 1 },
	{ id: 'nightstand', about: 'A juego con la cómoda.', name: 'Mesilla de noche', photos: photosOf('mesilla'), price: 980, stock: 14 },
	{ id: 'desk', about: 'De 140 × 65 cm, con dos cajones.', name: 'Escritorio con dos cajones y paso para los cables', photos: photosOf('escritorio'), price: 2650, stock: 5 },
	{ id: 'mirror', about: 'Marco de nogal.', name: 'Espejo ovalado', photos: photosOf('espejo'), price: 760, stock: 11 },
	{ id: 'rack', about: 'Cuatro brazos y base pesada.', name: 'Perchero de pie', photos: photosOf('perchero'), price: 640, stock: 0 },
	{ id: 'custom', about: 'La medimos en tu casa.', name: 'Encimera a medida', photos: [], price: 4100, stock: null },
	{ id: 'oil', about: 'Medio litro, para interior.', name: 'Aceite para madera', photos: [], price: 95, stock: 40 },
]
