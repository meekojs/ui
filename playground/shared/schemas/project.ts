import { labFlag, labList, labSchema, labText } from '../utils/labSchema'

export const projectPlans = [
	{ label: 'Gratis', value: 'free' },
	{ label: 'Equipo', value: 'team' },
	{ label: 'Empresa', value: 'company' },
]

export const projectAreas = [
	{ label: 'Diseño', value: 'design' },
	{ label: 'Desarrollo', value: 'code' },
	{ label: 'Ventas', value: 'sales' },
	{ label: 'Soporte', value: 'support' },
]

/** The same for the form and for the server. */
export const projectSchema = labSchema({
	areas: labList((areas) => !areas.every((area) => projectAreas.some(({ value }) => value === area)) && 'Elige áreas de la lista.'),
	name: labText((name) => !name.trim() && 'Escribe un nombre.'),
	notify: labFlag(),
	plan: labText((plan) => !projectPlans.some(({ value }) => value === plan) && 'Elige un plan.'),
})
