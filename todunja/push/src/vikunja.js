export class VikunjaError extends Error {
	constructor(status) {
		super(`Vikunja answered with status ${status}`)
		this.status = status
	}
}

// Calls Vikunja's API with the token of the person using Todunja; no credentials are stored.
export function createVikunja(baseUrl) {
	async function call(authorization, path, {method = 'GET', body} = {}) {
		const response = await fetch(`${baseUrl}/api/v2${path}`, {
			method,
			headers: {authorization, ...(body ? {'content-type': 'application/json'} : {})},
			body: body && JSON.stringify(body),
			signal: AbortSignal.timeout(10_000),
		})
		if (!response.ok) {
			throw new VikunjaError(response.status)
		}
		return response.status === 204 ? null : response.json()
	}

	return {
		currentUser: authorization => call(authorization, '/user'),

		async webhooks(authorization) {
			const all = []
			for (let page = 1; ; page++) {
				const {items, total_pages: pages} = await call(authorization, `/user/settings/webhooks?page=${page}`)
				all.push(...items ?? [])
				if (page >= (pages ?? 1)) {
					return all
				}
			}
		},

		createWebhook: (authorization, webhook) =>
			call(authorization, '/user/settings/webhooks', {method: 'POST', body: webhook}),

		async deleteWebhook(authorization, id) {
			try {
				await call(authorization, `/user/settings/webhooks/${id}`, {method: 'DELETE'})
			} catch (e) {
				if (e.status !== 404) {
					throw e
				}
			}
		},
	}
}
