/** Where a list of hours starts without one: nobody looks for one of the night first. */
const FIRST_SHOWN = '09:00'

/** Scrolls the list of hours of a panel to the chosen one, or to the first of the morning. Only the list: `scrollIntoView` would also move the page. */
export const showTime = (panel: HTMLElement) => {
	const list = panel.querySelector<HTMLElement>('[role="listbox"]')
	const options = [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
	const option = options.find((candidate) => candidate.ariaSelected === 'true') ?? options.find((candidate) => candidate.textContent.trim() >= FIRST_SHOWN)
	// Beside a calendar it has its own scroll; alone, it is that of the card.
	let scroller = list?.parentElement
	while (scroller && scroller.scrollHeight <= scroller.clientHeight) scroller = scroller.parentElement
	if (!scroller || !option) return
	scroller.scrollTop += option.getBoundingClientRect().top - scroller.getBoundingClientRect().top - (scroller.clientHeight - option.offsetHeight) / 2
}
