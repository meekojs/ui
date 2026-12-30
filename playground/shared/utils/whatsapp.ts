import type { UIFile, UIMessageStatus } from '@meekojs/ui/runtime'

import { addDays, formatDate, matchesText } from '@meekojs/ui/runtime'

import { type Client, sampleClients } from './clients'

export interface WhatsappMessage {
	id: string
	/** When it was said, in milliseconds. */
	at: number
	files?: readonly UIFile[]
	from: 'client' | 'us'
	/** Taken back for everybody: it only says that there was one. */
	isDeleted?: boolean
	isEdited?: boolean
	/** Taken out of here only. It is kept: it still counts for the time to answer, and others can quote it. */
	isHidden?: boolean
	/** One of each at most. */
	reactions?: { readonly client?: string; readonly us?: string }
	/** The one it answers. */
	replyTo?: string
	/** How one of ours is doing. */
	status?: UIMessageStatus
	text: string
	/** The client is still writing it. */
	typing?: boolean
}

export interface WhatsappChat {
	/** That of its client. */
	id: string
	client: Client
	/** There is nothing left to answer. */
	isDone: boolean
	/** The oldest one first. */
	messages: readonly WhatsappMessage[]
	unread: number
}

/** What a message can have besides its text. */
export interface WhatsappExtras {
	files?: readonly File[]
	/** The one it answers. */
	replyTo?: string
}

export type WhatsappView = 'done' | 'open' | 'unread'

const MINUTE = 60_000

const HOUR = 60 * MINUTE

/** How long WhatsApp lets a business write whatever it wants since the client wrote. After that, only a template. */
const REPLY_TIME = 24 * HOUR

/** How long the app lets one of ours be changed. */
const EDIT_TIME = 15 * MINUTE

/** How long the app lets one of ours be taken back from the client too. */
const DELETE_TIME = 60 * HOUR

/** The client has it, and still says something. */
const isDelivered = ({ from, isDeleted, status }: WhatsappMessage) => from === 'us' && !isDeleted && (status === 'read' || status === 'sent')

export const canEditMessage = (message: WhatsappMessage, now: number) => isDelivered(message) && message.text !== '' && now - message.at < EDIT_TIME

export const canDeleteForAll = (message: WhatsappMessage, now: number) => isDelivered(message) && now - message.at < DELETE_TIME

export const visibleMessages = ({ messages }: Pick<WhatsappChat, 'messages'>) => messages.filter(({ isHidden }) => !isHidden)

export const lastMessage = (chat: Pick<WhatsappChat, 'messages'>) => visibleMessages(chat).at(-1)

/** What is left to write to them freely, in milliseconds. Without it, only a template can be sent. */
export const replyTimeLeft = ({ messages }: Pick<WhatsappChat, 'messages'>, now: number) => {
	const heard = messages.filter(({ from, typing }) => from === 'client' && !typing).at(-1)
	return heard ? Math.max(0, heard.at + REPLY_TIME - now) : 0
}

/** Those of a view that have a text, the last one that said something first. The one that is open stays, although it was just read or resolved. */
export const filterChats = (chats: readonly WhatsappChat[], { openId, text, view }: { openId: string; text: string; view: WhatsappView }) =>
	chats
		.filter((chat) => chat.id === openId || (view === 'done' ? chat.isDone : view === 'unread' ? chat.unread > 0 : !chat.isDone))
		.filter(({ client }) => matchesText(`${client.name} ${client.phone}`, text))
		.sort((one, other) => (lastMessage(other)?.at ?? 0) - (lastMessage(one)?.at ?? 0))

/** Its hour, where it is read. */
export const formatHour = (at: number, timeZone: string) => new Intl.DateTimeFormat('es', { hour: '2-digit', hourCycle: 'h23', minute: '2-digit', timeZone }).format(at)

/** When something was said, as short as it can be: its hour, `Ayer` or its date. */
export const formatChatTime = (at: number, now: number, timeZone: string) => {
	const dayOf = (time: number) => new Intl.DateTimeFormat('en-CA', { day: '2-digit', month: '2-digit', timeZone, year: 'numeric' }).format(time)
	const day = dayOf(at)
	const today = dayOf(now)
	if (day === today) return formatHour(at, timeZone)
	return day === addDays(today, -1) ? 'Ayer' : formatDate(day)
}

/** What a message says, in a line. */
export const describeMessage = ({ files = [], from, isDeleted, text, typing }: WhatsappMessage) => {
	if (typing) return 'Escribiendo…'
	if (isDeleted) return from === 'us' ? 'Eliminaste este mensaje' : 'Se eliminó este mensaje'
	return text || (files.length > 1 ? `${files.length} archivos` : (files[0]?.name ?? ''))
}

/** What the last message says, in the list. */
export const previewMessage = (message: WhatsappMessage) => `${message.status === 'failed' ? 'No enviado: ' : ''}${describeMessage(message)}`

/** Those that are at hand in WhatsApp. */
export const whatsappReactions = [
	{ emoji: '👍', name: 'Me gusta' },
	{ emoji: '❤️', name: 'Me encanta' },
	{ emoji: '😂', name: 'Me divierte' },
	{ emoji: '😮', name: 'Me sorprende' },
	{ emoji: '😢', name: 'Me entristece' },
	{ emoji: '🙏', name: 'Gracias' },
] as const

/** Those that WhatsApp approved. */
export const whatsappTemplates = [
	{ label: 'Pedido listo', value: 'ready', write: (name: string) => `Hola, ${name}. Tu pedido ya está listo. ¿Qué día te viene bien que te lo llevemos?` },
	{ label: 'Seguimiento', value: 'follow-up', write: (name: string) => `Hola, ${name}. ¿Pudiste ver el presupuesto que te enviamos? Si tienes alguna duda, te ayudamos por aquí.` },
	{ label: 'Opinión', value: 'review', write: (name: string) => `Hola, ${name}. ¿Qué tal te va con tu compra? Tu opinión nos ayuda a mejorar.` },
] as const

/** What is answered the most. It is written where the message is, to change it before sending it. */
export const quickReplies = [
	{ label: 'Horario', text: 'Abrimos de lunes a viernes de 9:00 a 18:00, y los sábados de 9:00 a 13:00.' },
	{ label: 'Envíos', text: 'El envío dentro de la ciudad es gratis y tarda dos o tres días.' },
	{ label: 'Formas de pago', text: 'Puedes pagar en efectivo, con tarjeta o por transferencia.' },
] as const

type Said = [ago: number, from: WhatsappMessage['from'], text: string, more?: Partial<WhatsappMessage>]

/** Some to try the screens. In their place goes what asks for them to the database, in `server`. */
const samples: { client: string; isDone?: boolean; said: Said[]; unread?: number }[] = [
	{
		client: '1',
		said: [
			[26 * HOUR, 'client', 'Buenas tardes. ¿Tienen la mesa de comedor de roble?'],
			[26 * HOUR - MINUTE, 'client', 'La que caben seis personas.'],
			[25 * HOUR, 'us', 'Hola, Ana. Sí, la tenemos en 180 y en 220 cm.'],
			[25 * HOUR - MINUTE, 'us', 'Así queda la de 180.', { files: [{ name: 'mesa-comedor.svg', size: 1200, type: 'image/svg+xml', url: '/products/mesa-comedor.svg' }], reactions: { client: '❤️' } }],
			[50 * MINUTE, 'client', 'Me encanta. Ya hice el pedido.', { replyTo: '1-3' }],
			[48 * MINUTE, 'us', 'Lo vemos, es el 1042. Gracias, Ana.', { isEdited: true }],
			[4 * MINUTE, 'client', '¿Lo pueden traer el jueves por la tarde?'],
			[3 * MINUTE, 'client', 'Por la mañana no hay nadie en casa.'],
		],
		unread: 2,
	},
	{
		client: '10',
		said: [[22 * MINUTE, 'client', 'Buenos días. Necesitamos un presupuesto para doce sillas y cuatro mesas, con entrega en dos partes: la primera antes de fin de mes y la segunda cuando terminemos la obra.\n¿Hacen precio por cantidad?']],
		unread: 1,
	},
	{
		client: '2',
		said: [
			[3 * HOUR, 'client', '¿Hacen estanterías a medida?'],
			[3 * HOUR - 6 * MINUTE, 'us', 'Sí. Pásame el ancho y el alto y te doy un precio.'],
			[2 * HOUR + MINUTE, 'client', '', { isDeleted: true }],
			[2 * HOUR, 'client', '2,40 de ancho por 2 de alto.'],
			[2 * HOUR - 12 * MINUTE, 'us', 'Perfecto, hoy te lo envío.'],
		],
	},
	{
		client: '3',
		said: [
			[22 * HOUR + 30 * MINUTE, 'client', 'La silla llegó con una pata floja. ¿Qué hago?'],
			[22 * HOUR, 'us', 'Lo siento, Marta. ¿Nos mandas una foto y lo vemos?'],
		],
	},
	{
		client: '5',
		said: [
			[8 * HOUR, 'client', '¿Me confirmas la dirección del taller?'],
			[7 * HOUR, 'us', 'Claro: calle de la Madera, 12.', { status: 'failed' }],
		],
	},
	{
		client: '4',
		said: [
			[4 * 24 * HOUR, 'client', 'Gracias por el presupuesto. Lo hablo en casa y te digo.'],
			[4 * 24 * HOUR - 9 * MINUTE, 'us', 'Sin prisa, Pablo. Aquí estamos.', { status: 'delivered' }],
		],
	},
	{
		client: '9',
		isDone: true,
		said: [
			[6 * 24 * HOUR, 'us', 'Hola, Clara. El perchero va en camino.'],
			[5 * 24 * HOUR, 'client', 'Ya lo tengo. ¡Muchas gracias!'],
		],
	},
	{
		client: '8',
		isDone: true,
		said: [
			[9 * 24 * HOUR, 'client', '¿Abren los sábados?'],
			[9 * 24 * HOUR - 4 * MINUTE, 'us', 'Sí, de 9:00 a 13:00.'],
		],
	},
]

/** They are told from `now`, so there is always something of today. */
export const sampleChats = (now: number): WhatsappChat[] =>
	samples.map(({ client, isDone = false, said, unread = 0 }) => ({
		id: client,
		client: sampleClients.find(({ id }) => id === client)!,
		isDone,
		messages: said.map(([ago, from, text, more], place) => ({ id: `${client}-${place}`, at: now - ago, from, text, ...(from === 'us' && { status: 'read' as const }), ...more })),
		unread,
	}))
