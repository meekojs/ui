import type { UIFile } from '@meekojs/ui/runtime'

const wait = (delay: number) => new Promise((resolve) => setTimeout(resolve, delay))

const REPLIES = ['Perfecto, muchas gracias.', 'Genial, quedamos así.', 'Una cosa más: ¿me lo puedes confirmar el día antes?']

/**
 * The conversations of the page and what can be done with them. Here nothing leaves the browser: where it waits goes what
 * asks your server for it, and in place of `reply`, what the server tells of a message that comes.
 */
export const useWhatsappChats = (initial: readonly WhatsappChat[], openId: () => string) => {
	const chats = signal(initial)

	const change = (id: string, next: (chat: WhatsappChat) => Partial<WhatsappChat>) => {
		chats.value = chats.value.map((chat) => (chat.id === id ? { ...chat, ...next(chat) } : chat))
	}

	const replaceMessage = (id: string, messageId: string, next: (message: WhatsappMessage) => WhatsappMessage) => change(id, ({ messages }) => ({ messages: messages.map((message) => (message.id === messageId ? next(message) : message)) }))

	const changeMessage = (id: string, messageId: string, next: Partial<WhatsappMessage>) => replaceMessage(id, messageId, (message) => ({ ...message, ...next }))

	const add = (id: string, message: WhatsappMessage) => change(id, ({ messages }) => ({ messages: [...messages, message] }))

	let replies = 0

	const reply = async (id: string) => {
		const messageId = crypto.randomUUID()
		await wait(800)
		add(id, { id: messageId, at: Date.now(), from: 'client', text: '', typing: true })
		await wait(1800)
		changeMessage(id, messageId, { at: Date.now(), text: REPLIES[replies++ % REPLIES.length]!, typing: false })
		// One that was resolved is open again, and one that is not in sight has something to read.
		change(id, ({ unread }) => ({ isDone: false, unread: openId() === id ? 0 : unread + 1 }))
	}

	const deliver = async (id: string, messageId: string) => {
		changeMessage(id, messageId, { status: 'sending' })
		await wait(700)
		changeMessage(id, messageId, { status: 'sent' })
		await wait(400)
		changeMessage(id, messageId, { status: 'delivered' })
		await wait(900)
		changeMessage(id, messageId, { status: 'read' })
		await reply(id)
	}

	/** It is in the conversation at once: if it fails, it can be sent again from there. */
	const send = (id: string, text: string, { files = [], replyTo }: WhatsappExtras = {}) => {
		const messageId = crypto.randomUUID()
		// Here they are only in the browser; those of your server come with their own address.
		const attached = files.map((file): UIFile => ({ name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) }))
		add(id, { id: messageId, at: Date.now(), from: 'us', status: 'sending', text, ...(attached.length > 0 && { files: attached }), ...(replyTo && { replyTo }) })
		void deliver(id, messageId)
	}

	const edit = (id: string, messageId: string, text: string) => changeMessage(id, messageId, { isEdited: true, text })

	/** Of ours there is one, and the same one again takes it away. */
	const react = (id: string, messageId: string, emoji: string) => replaceMessage(id, messageId, ({ reactions: { us, ...others } = {}, ...message }) => ({ ...message, reactions: us === emoji ? others : { ...others, us: emoji } }))

	/** For everybody nothing of what it said is left; for us, only out of sight. */
	const remove = (id: string, messageId: string, isForAll: boolean) => {
		if (isForAll) replaceMessage(id, messageId, ({ at, from, status = 'sent' }) => ({ id: messageId, at, from, isDeleted: true, status, text: '' }))
		else changeMessage(id, messageId, { isHidden: true })
	}

	const setDone = (id: string, isDone: boolean) => change(id, () => ({ isDone }))

	const setUnread = (id: string, unread: number) => change(id, () => ({ unread }))

	return { chats, edit, react, remove, retry: deliver, send, setDone, setUnread }
}
