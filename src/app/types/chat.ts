/** What `UIComposer` sends. */
export interface UIComposerMessage {
	files: readonly File[]
	/** Without the spaces at its ends. */
	text: string
}

/** How a message that you send is doing. */
export type UIMessageStatus = 'failed' | 'read' | 'sending' | 'sent'
