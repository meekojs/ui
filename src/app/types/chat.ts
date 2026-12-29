/** What `UIComposer` sends. */
export interface UIComposerMessage {
	files: readonly File[]
	/** Without the spaces at its ends. */
	text: string
}

/** What somebody answers to a message with an emoji. */
export interface UIMessageReaction {
	/** Who, for a screen reader. */
	author: string
	emoji: string
}

/** How a message that you send is doing. */
export type UIMessageStatus = 'failed' | 'read' | 'sending' | 'sent'
