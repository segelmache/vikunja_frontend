import {defineConfig} from '@hey-api/openapi-ts'

// Run against a live instance, e.g.
//   VIKUNJA_OPENAPI_INPUT=http://localhost:3456/api/v2/openapi.json pnpm generate:api
const input = process.env.VIKUNJA_OPENAPI_INPUT
if (!input) {
	throw new Error('VIKUNJA_OPENAPI_INPUT must point to the instance\'s /api/v2/openapi.json')
}

export default defineConfig({
	input,
	output: 'src/api/generated',
	plugins: [
		'@hey-api/typescript',
		'@hey-api/sdk',
		{name: '@hey-api/client-fetch', throwOnError: true},
	],
})
