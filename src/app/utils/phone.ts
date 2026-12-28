/** As it is saved: `+` and up to 15 digits, with those of its country (E.164). Whether somebody answers is only known by calling or by sending a code. */
export const isPhone = (value: string) => /^\+[1-9]\d{6,14}$/.test(value)

/** It says its country: `+591…`, or `00591…`. */
export const isInternationalPhone = (text: string) => /^\s*(\+|00)/.test(text)

export interface PhoneCountry {
	/** Without the `+`. */
	callingCode: string
	/** What is dialled before a number inside the country, and is not part of it: the `0` of `0171…`. */
	trunk?: RegExp | undefined
}

/** What somebody wrote or pasted, as it is saved. A number that does not say its country takes that of `country`, and without it stays without `+`. */
export const parsePhone = (text: string, country?: PhoneCountry) => {
	// Some write both ways at once: +44 (0)20…
	const digits = text.replace('(0)', '').replaceAll(/\D/g, '')
	if (isInternationalPhone(text)) {
		const number = text.trimStart().startsWith('+') ? digits : digits.slice(2)
		return number && `+${number}`
	}
	const number = country?.trunk ? digits.replace(country.trunk, '') : digits
	return number && (country ? `+${country.callingCode}${number}` : number)
}
