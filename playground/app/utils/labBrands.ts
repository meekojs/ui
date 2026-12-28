export interface LabBrand {
	color: string
	name: string
}

/** Real ones, and two that are difficult: on the yellow a white text is not read, and in dark the navy is almost the page. */
export const labBrands: readonly LabBrand[] = [
	{ color: '#3d63dd', name: 'Azul' },
	{ color: '#4f46e5', name: 'Índigo' },
	{ color: '#dc2a2e', name: 'Rojo' },
	{ color: '#0f766e', name: 'Turquesa' },
	{ color: '#14806a', name: 'Verde' },
	{ color: '#1f5a7a', name: 'Petróleo' },
	{ color: '#ffc53d', name: 'Amarillo' },
	{ color: '#0a1633', name: 'Marino' },
]
