/** It keeps nothing: it is only here for UIForm to have a real server to talk to. */
export default defineApiRoute({
	auth: 'public',
	body: projectSchema,
	response: projectSchema,
	status: 201,
	form: { echo: ['areas', 'name', 'notify', 'plan'] },
	handler: ({ body }) => {
		if (body.name === 'Error') throw new Error('The lab was asked to fail.')
		if (body.name === 'Web') {
			throw new ApiError('NAME_TAKEN', 409, { issues: [{ message: 'Ya hay un proyecto con este nombre.', path: 'name' }] })
		}
		return body
	},
})
