export interface Client {
	id: string
	/** Where their orders go, if they do not say another place. */
	address: string
	email: string
	name: string
	/** `+59170000001`, or empty. */
	phone: string
}

/** Some to try the screens. In their place goes what asks for them to the database, in `server`. */
export const sampleClients: Client[] = [
	{ id: '1', address: 'Calle de la Madera, 12', email: 'ana.rojas@example.com', name: 'Ana Rojas', phone: '+59170000001' },
	{ id: '2', address: 'Avenida del Parque, 340, piso 2', email: 'luis@example.com', name: 'Luis Medina', phone: '+59170000002' },
	{ id: '3', address: 'Calle Mayor, 8', email: 'marta.vidal@example.com', name: 'Marta Vidal', phone: '+59170000003' },
	{ id: '4', address: 'Pasaje de los Olivos, 21', email: 'pablo@example.com', name: 'Pablo Soto', phone: '+59170000004' },
	{ id: '5', address: 'Avenida del Puerto, 77', email: 'elena.cruz@example.com', name: 'Elena Cruz', phone: '+59170000005' },
	{ id: '6', address: 'Calle del Molino, 3', email: 'hugo.ibarra@example.com', name: 'Hugo Ibarra', phone: '+59170000006' },
	{ id: '7', address: 'Plaza de la Fuente, 15', email: 'sofia@example.com', name: 'Sofía Luna', phone: '' },
	{ id: '8', address: 'Avenida de los Pinos, 208', email: 'mateo.paz@example.com', name: 'Mateo Paz', phone: '+59170000008' },
	{ id: '9', address: 'Calle del Río, 42', email: 'clara.nieto@example.com', name: 'Clara Nieto', phone: '+59170000009' },
	{ id: '10', address: 'Camino Viejo, 1', email: 'taller.sur@example.com', name: 'Carpintería y restauración del Sur', phone: '+59170000010' },
	{ id: '11', address: 'Calle de las Flores, 60', email: 'ines.vega@example.com', name: 'Inés Vega', phone: '+59170000011' },
	{ id: '12', address: '', email: 'tomas@example.com', name: 'Tomás Gil', phone: '' },
]
