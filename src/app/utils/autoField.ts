/** The control that a value says, for a field without `control`. An empty number is `null`, and an empty text `''`. */
export const controlOf = (value: unknown) => {
	if (typeof value === 'boolean') return 'checkbox'
	if (typeof value === 'number' || value === null) return 'number'
	return Array.isArray(value) ? 'select' : 'input'
}
