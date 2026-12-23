import {join} from 'node:path'
import {generateVAPIDKeys, sendNotification} from 'web-push'
import {createPushServer} from './server.js'
import {openStore} from './store.js'
import {createVikunja} from './vikunja.js'

function required(name) {
	const value = process.env[name]
	if (!value) {
		console.error(`${name} is not set`)
		process.exit(1)
	}
	return value
}

const vikunjaUrl = required('VIKUNJA_UPSTREAM').replace(/\/+$/, '')
const publicUrl = required('PUBLIC_URL').replace(/\/+$/, '')
if (!publicUrl.startsWith('https://')) {
	console.error('PUBLIC_URL has to be the https address people use for Todunja')
	process.exit(1)
}

const store = await openStore(join(process.env.DATA_DIR ?? './data', 'push.json'), generateVAPIDKeys)
const vapidDetails = {subject: publicUrl, ...store.data.vapid}

const server = createPushServer({
	store,
	vikunja: createVikunja(vikunjaUrl),
	publicUrl,
	send: (subscription, payload, options) =>
		sendNotification(subscription, payload, {...options, vapidDetails, timeout: 10_000}),
})

const port = Number(process.env.PORT ?? 8080)
server.listen(port, () => console.log(`Push service listening on port ${port}`))

for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, () => server.close(() => process.exit(0)))
}
