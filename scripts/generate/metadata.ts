/*
 * What the sources cannot say, written by hand: the group and the one-line purpose of each component, and the
 * description of each entry of `exports`. A component or an entry without its line fails the generation.
 */

export const groups = ['chat', 'content', 'form', 'navigation', 'overlay'] as const

export interface ComponentMetadata {
	readonly group: (typeof groups)[number]
	readonly summary: string
}

export interface ModuleMetadata {
	readonly summary: string
	/** The guide of the public MCP server that covers it, with `#section`. */
	readonly guide?: string
}

const inGroup = (group: ComponentMetadata['group'], summaries: Readonly<Record<string, string>>): Record<string, ComponentMetadata> => Object.fromEntries(Object.entries(summaries).map(([name, summary]) => [name, { group, summary }]))

export const components: Readonly<Record<string, ComponentMetadata>> = {
	...inGroup('content', {
		UIAccordion: 'Sections that open and close, one at a time or several',
		UIAccordionItem: 'A section of `UIAccordion`, or one on its own',
		UIAlert: 'A notice that stays in the page',
		UIApp: 'What goes around the app: toasts, modals, tooltips and the link to the content',
		UIAvatar: 'The photo or the initials of a person',
		UIBadge: 'How something is, or how many there are',
		UIButton: 'The actions: variants, loading, only an icon, or a link',
		UICard: 'The base of everything that has a surface',
		UIChart: 'How something changes or how much each part weighs, with its figures',
		UICodeBlock: 'A code, to read it and copy it',
		UICopyButton: 'Copies a text, and says so in its icon',
		UIDescriptionList: 'The data of one thing: its name and its value',
		UIDiff: 'What has changed between two texts',
		UIEmpty: 'What is seen when there is nothing, and what to do',
		UIFlag: 'The flag of a country',
		UIFlowCanvas: 'Cards on a canvas that is dragged and zoomed, with lines between them',
		UIImage: 'A photo, whose place is there before it comes and stays if it does not',
		UIItem: 'Someone or something in a row',
		UIItemList: 'Several `UIItem`, that can be put in order by hand',
		UILocaleSwitcher: 'The language of the page',
		UIPage: 'The content of a page: its width, its margins and the space between its parts',
		UIPageHeader: 'The title of a page or of a section, with what can be done in it',
		UIProgress: 'How far something that takes time has gone',
		UIProse: 'A long text: an article, some terms, the answer of an assistant',
		UIReorderGrip: 'What a row of `useReorder` is moved by: dragging, with a menu or with the arrows',
		UISection: 'A part of the page, with its title and its own address',
		UISkeleton: 'The place of what is about to come, so that nothing moves',
		UISparkline: 'How something goes, in the height of a line of text',
		UISpinner: 'The ring of what is loading, alone or in a round card',
		UISplitView: 'Two panels, whose sizes the visitor chooses',
		UIStat: 'A figure that matters, and how much it has changed',
		UISteps: 'The steps of something that goes in order, and the current one',
		UISurface: 'A part of the page with a background color of its own, that changes with the theme',
		UITable: 'Rows and columns that are sorted, chosen, paged and loaded',
		UITableOfContents: 'The parts of a page, and the one being read',
		UITheme: 'Changes between light and dark',
		UIWeekCalendar: 'A week, to choose one of its days and see what it has: an agenda',
	}),
	...inGroup('form', {
		UIAutocomplete: 'A free text with suggestions, its own or from the server',
		UIAutoField: 'The control that suits each value of a form, without choosing it',
		UICalendar: 'A month, to choose a day or a range',
		UICheckbox: 'A checkbox, or a switch for what applies at once',
		UICheckboxGroup: 'Several options among a few, all of them in sight',
		UICombobox: 'One option or several among many, with a search over the list',
		UICountrySelect: 'A country with its flag, from a list with a search',
		UIDateInput: 'A date, a range or a date with its time, written or from the calendar',
		UIField: 'The label, the help and the error of any control',
		UIFileInput: 'Files that are chosen or dropped, with their progress and their order',
		UIFileList: 'The files that are already there, to see them, take them away or put them in order',
		UIForm: 'A card that validates, also in a modal that waits for its data',
		UIFormErrors: 'Everything to correct in a long form, and how to go to it',
		UIInput: 'A text field with its label, its help and its error',
		UIInputOTP: 'A code that was sent, in boxes: it is pasted, and the phone fills it in',
		UINumberInput: 'A number with its unit, its limits and its buttons',
		UIPhoneInput: 'A phone, with the calling code of its country',
		UIRadioGroup: 'One option among a few, all of them in sight',
		UISearchInput: 'A search that is emptied with a click or with Escape',
		UISegmentedControl: 'One option among a few short ones, in a single box',
		UISelect: 'One option or several of a list',
		UISlider: 'A number or a range chosen by eye, dragging',
		UITextarea: 'A text of several lines, that grows as it is written',
		UITimeInput: 'A time, written or from a list',
	}),
	...inGroup('overlay', {
		UICommandPalette: 'A search of pages and actions, with Ctrl K',
		UIDrawer: 'A panel at a side of the screen',
		UILeaveGuard: 'Asks before leaving a page with something unsaved',
		UIMenu: 'The actions of a button, with the keyboard of a menu',
		UIMenuItem: 'An action of a `UIMenu`: a button, a link, or one that is on or off',
		UIModal: 'A card on a native dialog',
		UINotifications: 'A bell with how many are unread, and the notices of the app',
		UIPopover: 'A card beside the button that opens it',
		UISubmenu: 'A `UIMenu` inside another one',
	}),
	...inGroup('chat', {
		UIComposer: 'Where a message is written: it grows, takes files and is sent with Enter',
		UIMessage: 'What someone says, and whether it has arrived',
		UIMessageQuote: 'The message that another one answers, in a line',
		UIMessageList: 'A conversation, that follows the last message without moving who reads above',
	}),
	...inGroup('navigation', {
		UIBreadcrumb: 'Where this page is, and how to go up',
		UIFooter: 'What closes a site: where to go and what the law asks for',
		UINavbar: 'The bar at the top: the name, the links and the actions',
		UINavList: 'The links of a sidebar, in groups',
		UINavTabs: 'Tabs that are pages, each one with its address',
		UIPagination: 'Where one is in a long list, and how to go to the rest',
		UISidebar: 'The menu at the side, which is a drawer on a phone',
		UITabs: 'Parts of the same thing, of which one is seen',
	}),
}

/** The entries of `exports`, in reading order. */
export const modules: Readonly<Record<string, ModuleMetadata>> = {
	'.': { summary: 'The Meeko module of the UI kit: registers the `UI*` components and their styles, and types its options and tokens.', guide: 'tooling#@meekojs/ui' },
	'./runtime': { summary: 'Composables, utilities and types: `useToast`, `useModal`, `useConfirm`, `useFieldValue`, `useDragScroll`, `useFullscreen`, `sortRows` and the `UI<Name>Props` of each component.' },
	'./components/*.meeko': { summary: "Each component with its types, for who writes their own version of one around it: `import * as Button from '@meekojs/ui/components/UIButton.meeko'`." },
	'./styles/layers.css': { summary: 'The order of the CSS layers of UI, for the sheet of a package whose components go on top of it.' },
}

/** The entries of `exports` that no application imports: data about the package. */
const dataEntries = new Set(['./api.json', './catalog.json', './package.json'])

/** The entries of `exports` that need a description: one that is `null` is closed. */
export const publicEntries = (exports: Readonly<Record<string, unknown>>): string[] => Object.keys(exports).filter((entry) => !dataEntries.has(entry) && exports[entry] !== null)

/** The disagreements between a list of names and what is written by hand about them, one sentence each. */
export function metadataProblems(names: readonly string[], metadata: Readonly<Record<string, { readonly summary: string }>>): string[] {
	const known = new Set(names)
	return [
		...names.filter((name) => !metadata[name]?.summary.trim()).map((name) => `${name} has no summary in scripts/generate/metadata.ts`),
		...Object.keys(metadata)
			.filter((name) => !known.has(name))
			.map((name) => `scripts/generate/metadata.ts describes ${name}, which does not exist`),
	]
}
