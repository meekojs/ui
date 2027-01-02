/*
 * The classes of each piece that the sheet of an app may name. They are public: to rename or remove one is a breaking
 * change, as with a prop. Any other `ui-` class is internal. `root` is the one beside `class`; each other part has the
 * name of the prop or the snippet that it shows, or its own one, of `ownParts`, if the piece paints it by itself.
 *
 * A piece that is not here has no class of its own for what it shows: a control, such as UISelect, is a UIField.
 */
export const stableClasses: Readonly<Record<string, Readonly<Record<string, string>>>> = {
	UIAccordion: { root: 'ui-accordion-card' },
	UIAccordionItem: { root: 'ui-accordion-item', title: 'ui-accordion-title' },
	UIAlert: { root: 'ui-alert', actions: 'ui-alert-actions', default: 'ui-alert-content' },
	UIAvatar: { root: 'ui-avatar' },
	UIBadge: { root: 'ui-badge' },
	UIBreadcrumb: { root: 'ui-breadcrumb', name: 'ui-breadcrumb-label' },
	UIButton: { root: 'ui-button' },
	UICalendar: { root: 'ui-calendar' },
	UICard: { root: 'ui-card', actions: 'ui-card-actions', default: 'ui-card-body', description: 'ui-card-description', flush: 'ui-card-rows', footer: 'ui-card-footer', header: 'ui-card-header', title: 'ui-card-title' },
	UIChart: { root: 'ui-chart' },
	UICodeBlock: { root: 'ui-code-block' },
	UICommandPalette: { root: 'ui-command-trigger' },
	UIComposer: { root: 'ui-composer', footer: 'ui-composer-footer', footerEnd: 'ui-composer-footer-end' },
	UICopyButton: { root: 'ui-copy-button' },
	UIDescriptionList: { root: 'ui-descriptions' },
	UIDiff: { root: 'ui-diff' },
	UIDrawer: { root: 'ui-drawer-card' },
	UIEmpty: { root: 'ui-empty', default: 'ui-empty-actions', icon: 'ui-empty-icon', title: 'ui-empty-title' },
	UIField: { root: 'ui-field', aside: 'ui-field-aside', description: 'ui-field-message', error: 'ui-field-error', label: 'ui-field-label' },
	UIFileInput: { root: 'ui-file-input' },
	UIFlag: { root: 'ui-flag' },
	UIFlowCanvas: { root: 'ui-flow', card: 'ui-flow-card' },
	UIFooter: { root: 'ui-footer', title: 'ui-brand', actions: 'ui-footer-actions', description: 'ui-footer-description' },
	UIImage: { root: 'ui-image', fallback: 'ui-image-empty' },
	UIInput: { action: 'ui-input-action', icon: 'ui-input-icon' },
	UIItem: { root: 'ui-item', actions: 'ui-item-actions', default: 'ui-item-content', description: 'ui-item-description', media: 'ui-item-media', meta: 'ui-item-meta', title: 'ui-item-title' },
	UIMenu: { root: 'ui-menu-card' },
	UIMessage: { root: 'ui-message', actions: 'ui-message-actions', author: 'ui-message-author', avatar: 'ui-message-avatar', status: 'ui-message-status' },
	UIMessageList: { root: 'ui-message-list' },
	UIModal: { root: 'ui-modal-card' },
	UINavbar: { root: 'ui-navbar', actions: 'ui-navbar-actions', drawer: 'ui-nav-drawer', items: 'ui-navbar-links', title: 'ui-brand', toggle: 'ui-navbar-toggle' },
	UINavList: { root: 'ui-nav-list', badge: 'ui-nav-badge', icon: 'ui-nav-icon', item: 'ui-nav-item', name: 'ui-nav-label' },
	UINavTabs: { root: 'ui-tabs-list' },
	UINotifications: { root: 'ui-notifications', items: 'ui-notifications-list', panel: 'ui-notifications-card' },
	UIPage: { root: 'ui-page' },
	UIPageHeader: { root: 'ui-page-header', actions: 'ui-page-header-actions', description: 'ui-page-header-description', title: 'ui-page-header-title' },
	UIPagination: { root: 'ui-pagination' },
	UIPopover: { root: 'ui-popover-card' },
	UIProse: { root: 'ui-prose' },
	UISection: { root: 'ui-section' },
	UISidebar: { root: 'ui-sidebar', title: 'ui-brand' },
	UISkeleton: { root: 'ui-skeleton' },
	UISparkline: { root: 'ui-sparkline' },
	UISpinner: { root: 'ui-spinner' },
	UISplitView: { root: 'ui-split', back: 'ui-split-back', end: 'ui-split-end', start: 'ui-split-start' },
	UIStat: { root: 'ui-stat', description: 'ui-stat-description', label: 'ui-stat-label', value: 'ui-stat-value' },
	UISteps: { root: 'ui-steps', content: 'ui-step-content' },
	UISurface: { root: 'ui-surface' },
	UITable: { root: 'ui-table-card' },
	UITableOfContents: { root: 'ui-toc', label: 'ui-toc-title' },
	UITabs: { panel: 'ui-tabs-panel' },
	UIWeekCalendar: { root: 'ui-week-calendar', day: 'ui-week-panel' },
}

/** The parts that are not a prop nor a snippet of their piece: what it paints by itself, and `back`, which an app writes. */
export const ownParts: readonly string[] = ['back', 'badge', 'drawer', 'icon', 'item', 'name', 'panel', 'toggle']

/** Those that are not of a piece: an app writes them in its own elements. As stable as the others. */
export const stableUtilities: Readonly<Record<string, string>> = {
	'ui-visually-hidden': 'A text only for a screen reader.',
}
