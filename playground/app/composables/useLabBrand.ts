const brand = signal<string | undefined>(undefined)

/** The brand of the whole lab, until it is loaded again: to see all its pages with it. */
export const useLabBrand = () => {
	const set = (color: string | undefined) => {
		brand.value = color
		if (color) document.documentElement.style.setProperty('--color-primary', color)
		else document.documentElement.style.removeProperty('--color-primary')
	}

	return { brand, set }
}
