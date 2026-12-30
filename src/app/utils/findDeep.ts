/** As `querySelectorAll`, also inside the web components: in each shadow root that is open. */
export const findDeep = <T extends Element>(root: ParentNode, selector: string): T[] => [
	...root.querySelectorAll<T>(selector),
	...[...root.querySelectorAll('*')].flatMap(({ shadowRoot }) => (shadowRoot ? findDeep<T>(shadowRoot, selector) : [])),
]
