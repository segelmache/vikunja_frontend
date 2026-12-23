import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto'
import {createServer} from 'node:http'
import {messageFor, testMessage} from './messages.js'

export const EVENTS = ['task.reminder.fired', 'tasks.overdue']

const HOOK_PATH = '/push/hook/'
const HOOK_BODY_LIMIT = 10 * 1024 * 1024
const BODY_LIMIT = 16 * 1024
const MAX_DEVICES = 20

// A reminder that could not be delivered for half a day (device off) is no longer useful.
const TTL_SECONDS = 12 * 60 * 60

// The endpoint comes from the browser and this service posts to it, so only the browsers' own push services are allowed.
const PUSH_SERVICES = ['googleapis.com', 'google.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com']

class HttpError extends Error {
	constructor(status, detail) {
		super(detail)
		this.status = status
	}
}

async function readBody(request, limit) {
	const chunks = []
	let size = 0
	for await (const chunk of request) {
		size += chunk.length
		if (size > limit) {
			throw new HttpError(413, 'Request too large')
		}
		chunks.push(chunk)
	}
	return Buffer.concat(chunks)
}

function parseJson(body) {
	try {
		const value = JSON.parse(body)
		if (typeof value === 'object' && value !== null) {
			return value
		}
	} catch {
		// Answered below.
	}
	throw new HttpError(400, 'Invalid JSON')
}

function isPushService(endpoint) {
	if (typeof endpoint !== 'string' || !URL.canParse(endpoint)) {
		return false
	}
	const {protocol, hostname, port} = new URL(endpoint)
	return protocol === 'https:' && port === '' && PUSH_SERVICES.some(s => hostname === s || hostname.endsWith(`.${s}`))
}

function isTimeZone(value) {
	try {
		new Intl.DateTimeFormat('en', {timeZone: value})
		return typeof value === 'string'
	} catch {
		return false
	}
}

const isKey = (value, bytes) => typeof value === 'string' && Buffer.from(value, 'base64url').length === bytes

function parseDevice({subscription, locale, timeZone, overdue}) {
	const {endpoint, keys} = subscription ?? {}
	if (!isPushService(endpoint) || !isKey(keys?.p256dh, 65) || !isKey(keys?.auth, 16)) {
		throw new HttpError(400, 'Invalid push subscription')
	}
	return {
		subscription: {endpoint, keys: {p256dh: keys.p256dh, auth: keys.auth}},
		locale: locale === 'de' ? 'de' : 'en',
		timeZone: isTimeZone(timeZone) ? timeZone : 'UTC',
		overdue: overdue !== false,
	}
}

function isSignedWith(secret, body, signature) {
	const expected = createHmac('sha256', secret).update(body).digest()
	const actual = Buffer.from(typeof signature === 'string' ? signature : '', 'hex')
	return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export function createPushServer({store, vikunja, publicUrl, send}) {
	const {users} = store.data

	// Changes to subscriptions run one after another, so two tabs starting at once do not create two webhooks.
	let queue = Promise.resolve()
	const exclusive = task => {
		const result = queue.then(task)
		queue = result.catch(() => {})
		return result
	}

	async function authenticate(request) {
		const {authorization} = request.headers
		if (!authorization) {
			throw new HttpError(401, 'Not signed in')
		}
		try {
			const user = await vikunja.currentUser(authorization)
			return {authorization, userId: String(user.id)}
		} catch (e) {
			if (e.status === 401 || e.status === 403) {
				throw new HttpError(401, 'Not signed in')
			}
			throw e
		}
	}

	function forget(endpoint) {
		for (const user of Object.values(users)) {
			user.devices = user.devices.filter(d => d.subscription.endpoint !== endpoint)
		}
	}

	// Vikunja reports events through a webhook of the user. It is created on the first device and repaired
	// when it was deleted; leftovers from a lost data folder are removed.
	async function ensureWebhook(authorization, userId) {
		const prefix = publicUrl + HOOK_PATH
		const existing = (await vikunja.webhooks(authorization)).filter(w => w.target_url.startsWith(prefix))
		const known = users[userId]
		for (const webhook of existing) {
			if (webhook.id !== known?.webhookId) {
				await vikunja.deleteWebhook(authorization, webhook.id)
			}
		}
		if (known && existing.some(w => w.id === known.webhookId)) {
			return known
		}

		const hookId = randomBytes(16).toString('hex')
		const secret = randomBytes(32).toString('hex')
		const {id} = await vikunja.createWebhook(authorization, {target_url: prefix + hookId, events: EVENTS, secret})
		users[userId] = {webhookId: id, hookId, secret, devices: known?.devices ?? []}
		return users[userId]
	}

	async function deliver(device, message) {
		try {
			await send(device.subscription, JSON.stringify(message), {TTL: TTL_SECONDS, urgency: 'high'})
			return true
		} catch (e) {
			// The browser dropped the subscription (app removed, permission withdrawn).
			if (e.statusCode === 404 || e.statusCode === 410) {
				forget(device.subscription.endpoint)
				await store.save()
			} else {
				console.error(`Push to ${new URL(device.subscription.endpoint).hostname} failed: ${e.statusCode ?? ''} ${e.message}`)
			}
			return false
		}
	}

	async function subscribe(request) {
		const {authorization, userId} = await authenticate(request)
		const device = parseDevice(parseJson(await readBody(request, BODY_LIMIT)))
		await exclusive(async () => {
			const user = await ensureWebhook(authorization, userId)
			// A browser belongs to whoever signed in last.
			forget(device.subscription.endpoint)
			user.devices = [...user.devices, device].slice(-MAX_DEVICES)
			await store.save()
		})
	}

	async function unsubscribe(request) {
		const {authorization, userId} = await authenticate(request)
		const {endpoint} = parseJson(await readBody(request, BODY_LIMIT))
		await exclusive(async () => {
			const user = users[userId]
			if (!user) {
				return
			}
			user.devices = user.devices.filter(d => d.subscription.endpoint !== endpoint)
			await store.save()
			if (!user.devices.length) {
				await vikunja.deleteWebhook(authorization, user.webhookId)
				delete users[userId]
				await store.save()
			}
		})
	}

	async function test(request) {
		const {userId} = await authenticate(request)
		const {endpoint} = parseJson(await readBody(request, BODY_LIMIT))
		const device = users[userId]?.devices.find(d => d.subscription.endpoint === endpoint)
		if (!device) {
			throw new HttpError(404, 'This device is not subscribed')
		}
		if (!await deliver(device, testMessage(device))) {
			throw new HttpError(502, 'The push service did not accept the message')
		}
	}

	async function hook(request, hookId) {
		const user = Object.values(users).find(u => u.hookId === hookId)
		if (!user) {
			throw new HttpError(404, 'Not found')
		}
		const body = await readBody(request, HOOK_BODY_LIMIT)
		if (!isSignedWith(user.secret, body, request.headers['x-vikunja-signature'])) {
			throw new HttpError(403, 'Invalid signature')
		}
		const event = parseJson(body)
		// Always a success for Vikunja: a retry would repeat the message on the devices that did get it.
		await Promise.all(user.devices.map(async device => {
			const message = messageFor(event, device)
			if (message) {
				await deliver(device, message)
			}
		}))
	}

	const routes = {
		'GET /push/health': () => ({}),
		'GET /push/config': () => ({publicKey: store.data.vapid.publicKey}),
		'PUT /push/subscription': subscribe,
		'DELETE /push/subscription': unsubscribe,
		'POST /push/test': test,
	}

	return createServer(async (request, response) => {
		const reply = (status, body) => {
			response.writeHead(status, {'content-type': 'application/json', 'cache-control': 'no-store'})
			response.end(body && JSON.stringify(body))
		}
		try {
			const {pathname} = new URL(request.url, 'http://localhost')
			const route = routes[`${request.method} ${pathname}`]
			if (route) {
				const result = await route(request)
				reply(result ? 200 : 204, result)
			} else if (request.method === 'POST' && pathname.startsWith(HOOK_PATH)) {
				await hook(request, pathname.slice(HOOK_PATH.length))
				reply(204)
			} else {
				throw new HttpError(404, 'Not found')
			}
		} catch (e) {
			if (e instanceof HttpError) {
				reply(e.status, {detail: e.message})
			} else {
				console.error(`${request.method} ${request.url.replace(/(hook\/).*/, '$1…')}: ${e.message}`)
				reply(502, {detail: 'The push service could not reach Vikunja'})
			}
		}
	})
}
