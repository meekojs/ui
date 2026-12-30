/** Without UIApp nothing would come out, and nothing would say why: `await` of a modal would never end. */
export const needsApp = (name: string) => {
	// The notices of a dialog are its own.
	if (!document.querySelector('.ui-toast-log:not(dialog *)')) console.error(`${name} needs <UIApp> around <MeekoOutlet /> in app/app.meeko`)
}
