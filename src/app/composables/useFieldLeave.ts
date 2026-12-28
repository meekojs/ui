/** The `on:focusout` of what has several controls inside: the field is only left when the focus goes out of all of them. */
export const useFieldLeave = (field: () => undefined | { blur: () => void }) => (event: FocusEvent) => {
	if (!(event.currentTarget as Element).contains(event.relatedTarget as Node | null)) field()?.blur()
}
