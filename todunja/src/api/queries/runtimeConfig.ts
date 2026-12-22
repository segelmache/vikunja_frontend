import {queryOptions, useQuery} from '@tanstack/vue-query'

// /config.json is written by nginx from the container's environment (deploy/nginx.conf), so one image
// fits every installation. It is not part of Vikunja's API.
export const vikunjaWebUrlQuery = () => queryOptions({
	queryKey: ['runtime-config', 'vikunja-web-url'] as const,
	queryFn: async () => {
		try {
			const config = await (await fetch('/config.json')).json() as {vikunjaUrl?: unknown}
			const url = config.vikunjaUrl
			return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : ''
		} catch {
			// The dev server and plain static hosting have no config.json.
			return ''
		}
	},
})

export const useVikunjaWebUrl = () => useQuery(vikunjaWebUrlQuery())
