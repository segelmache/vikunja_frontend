import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {once} from 'node:events'
import {mkdtemp, readFile, stat, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach, beforeEach, describe, it} from 'node:test'
import {messageFor} from '../src/messages.js'
import {createPushServer, EVENTS} from '../src/server.js'
import {openStore} from '../src/store.js'

const PUBLIC_URL = 'https://todo.example.com'
const KEYS = {p256dh: Buffer.alloc(65, 1).toString('base64url'), auth: Buffer.alloc(16, 2).toString('base64url')}
const subscription = (id, host = 'fcm.googleapis.com') => ({endpoint: `https://${host}/${id}`, keys: KEYS})

function fakeVikunja() {
	const users = {'Bearer ann': 1, 'Bearer bob': 2}
	const hooks = []
	let nextId = 1
	const denied = () => Object.assign(new Error('denied'), {status: 401})
	const userOf = auth => users[auth] ?? (() => {
		throw denied()
	})()
	return {
		hooks,
		currentUser: async auth => ({id: userOf(auth)}),
		webhooks: async auth => hooks.filter(h => h.userId === userOf(auth)),
		createWebhook: async (auth, hook) => {
			const created = {...hook, id: nextId++, userId: userOf(auth)}
			hooks.push(created)
			return created
		},
		deleteWebhook: async (_auth, id) => {
			const index = hooks.findIndex(h => h.id === id)
			if (index >= 0) {
				hooks.splice(index, 1)
			}
		},
	}
}

describe('push server', () => {
	let server, base, store, vikunja, sent, failWith

	beforeEach(async () => {
		const dir = await mkdtemp(join(tmpdir(), 'push-'))
		store = await openStore(join(dir, 'push.json'), () => ({publicKey: 'pub', privateKey: 'priv'}))
		vikunja = fakeVikunja()
		sent = []
		failWith = {}
		server = createPushServer({
			store, vikunja, publicUrl: PUBLIC_URL,
			send: async (sub, payload) => {
				const status = failWith[sub.endpoint]
				if (status) {
					throw Object.assign(new Error('rejected'), {statusCode: status})
				}
				sent.push({endpoint: sub.endpoint, ...JSON.parse(payload)})
			},
		})
		server.listen(0)
		await once(server, 'listening')
		base = `http://127.0.0.1:${server.address().port}`
	})
	afterEach(() => server.close())

	const call = (method, path, body, token = 'ann') => fetch(base + path, {
		method,
		headers: token ? {authorization: `Bearer ${token}`} : {},
		body: body && JSON.stringify(body),
	})
	const subscribe = (id, token, extra = {}) =>
		call('PUT', '/push/subscription', {subscription: subscription(id), locale: 'de', timeZone: 'Europe/Berlin', ...extra}, token)
	const fire = (hook, event, secret = hook.secret) => {
		const body = JSON.stringify(event)
		return fetch(base + new URL(hook.target_url).pathname, {
			method: 'POST',
			headers: {'x-vikunja-signature': createHmac('sha256', secret).update(body).digest('hex')},
			body,
		})
	}
	const reminder = {event_name: 'task.reminder.fired', data: {task: {id: 7, title: 'Müll'}, project: {title: 'Haus'}}}

	it('offers the public key only', async () => {
		assert.deepEqual(await (await call('GET', '/push/config', undefined, null)).json(), {publicKey: 'pub'})
	})

	it('needs a valid session', async () => {
		assert.equal((await subscribe('a', null)).status, 401)
		assert.equal((await subscribe('a', 'stranger')).status, 401)
		assert.equal((await call('POST', '/push/test', {endpoint: 'x'}, 'stranger')).status, 401)
	})

	it('creates one webhook for all devices of a user, also when they start together', async () => {
		await Promise.all([subscribe('a'), subscribe('b'), subscribe('a')])
		assert.equal(vikunja.hooks.length, 1)
		assert.deepEqual(vikunja.hooks[0].events, EVENTS)
		await fire(vikunja.hooks[0], reminder)
		assert.deepEqual(sent.map(s => s.endpoint).sort(), ['https://fcm.googleapis.com/a', 'https://fcm.googleapis.com/b'])
	})

	it('repairs a deleted webhook, removes leftovers and keeps foreign ones', async () => {
		await vikunja.createWebhook('Bearer ann', {target_url: `${PUBLIC_URL}/push/hook/old`})
		await vikunja.createWebhook('Bearer ann', {target_url: 'https://other.example.com/'})
		await subscribe('a')
		await subscribe('b')
		assert.deepEqual(vikunja.hooks.map(h => h.id), [2, 3])
		await vikunja.deleteWebhook('', 3)
		await subscribe('b')
		assert.deepEqual(vikunja.hooks.map(h => h.id), [2, 4])
		await fire(vikunja.hooks[1], reminder)
		assert.equal(sent.length, 2)
	})

	it('refuses addresses that are not a browser push service', async () => {
		for (const endpoint of ['http://fcm.googleapis.com/a', 'https://192.168.2.1/a', 'https://evilgoogleapis.com/a',
			'https://fcm.googleapis.com:8443/a', 'https://push.apple.com.evil.example/a', 'nonsense', undefined]) {
			assert.equal((await call('PUT', '/push/subscription', {subscription: {endpoint, keys: KEYS}})).status, 400, endpoint)
		}
		assert.equal((await call('PUT', '/push/subscription', {subscription: {endpoint: 'https://fcm.googleapis.com/a'}})).status, 400)
		for (const host of ['updates.push.services.mozilla.com', 'web.push.apple.com', 'wns2-am3p.notify.windows.com']) {
			assert.equal((await call('PUT', '/push/subscription', {subscription: subscription('a', host)})).status, 204, host)
		}
	})

	it('only accepts events signed with the webhook secret', async () => {
		await subscribe('a')
		assert.equal((await fire(vikunja.hooks[0], reminder, 'wrong')).status, 403)
		assert.equal((await fetch(base + new URL(vikunja.hooks[0].target_url).pathname, {method: 'POST', body: '{}'})).status, 403)
		assert.equal((await fetch(`${base}/push/hook/unknown`, {method: 'POST', body: '{}'})).status, 404)
		assert.equal(sent.length, 0)
	})

	it('drops devices the push service no longer knows, and keeps them on other errors', async () => {
		await subscribe('gone')
		await subscribe('flaky')
		failWith = {'https://fcm.googleapis.com/gone': 410, 'https://fcm.googleapis.com/flaky': 500}
		assert.equal((await fire(vikunja.hooks[0], reminder)).status, 204)
		assert.deepEqual(store.data.users['1'].devices.map(d => d.subscription.endpoint), ['https://fcm.googleapis.com/flaky'])
	})

	it('hands a device over to the account that signed in last', async () => {
		await subscribe('a', 'ann')
		await subscribe('a', 'bob')
		await fire(vikunja.hooks[0], reminder)
		assert.equal(sent.length, 0)
		await fire(vikunja.hooks[1], reminder)
		assert.equal(sent.length, 1)
	})

	it('removes the webhook with the last device, and nobody else\'s device', async () => {
		await subscribe('a')
		await subscribe('b')
		await call('DELETE', '/push/subscription', subscription('a'), 'bob')
		assert.equal(store.data.users['1'].devices.length, 2)
		await call('DELETE', '/push/subscription', subscription('a'))
		assert.equal(vikunja.hooks.length, 1)
		await call('DELETE', '/push/subscription', subscription('b'))
		assert.equal(vikunja.hooks.length, 0)
		assert.deepEqual(store.data.users, {})
	})

	it('sends a test message to the asking device only', async () => {
		await subscribe('a')
		await subscribe('b')
		assert.equal((await call('POST', '/push/test', subscription('b'))).status, 204)
		assert.deepEqual(sent.map(s => s.endpoint), ['https://fcm.googleapis.com/b'])
		assert.equal((await call('POST', '/push/test', subscription('b'), 'bob')).status, 404)
		failWith = {'https://fcm.googleapis.com/a': 403}
		assert.equal((await call('POST', '/push/test', subscription('a'))).status, 502)
	})
})

describe('store', () => {
	it('keeps keys and devices across restarts and is private', async () => {
		const file = join(await mkdtemp(join(tmpdir(), 'push-')), 'sub', 'push.json')
		const first = await openStore(file, () => ({publicKey: 'one'}))
		first.data.users['1'] = {devices: []}
		await first.save()
		const second = await openStore(file, () => ({publicKey: 'two'}))
		assert.equal(second.data.vapid.publicKey, 'one')
		assert.deepEqual(second.data.users, {'1': {devices: []}})
		assert.equal((await stat(file)).mode & 0o777, 0o600)
	})

	it('does not replace a damaged file with new keys', async () => {
		const file = join(await mkdtemp(join(tmpdir(), 'push-')), 'push.json')
		await writeFile(file, '{broken')
		await assert.rejects(openStore(file, () => ({})))
		assert.equal(await readFile(file, 'utf8'), '{broken')
	})
})

describe('messages', () => {
	const device = {locale: 'de', timeZone: 'Europe/Berlin', overdue: true}
	const task = {id: 7, title: 'Müll', project_id: 3, due_date: '2026-12-24T14:00:00Z'}
	const fired = (t, d = device) => messageFor({event_name: 'task.reminder.fired', data: {task: t, project: {title: 'Haus'}}}, d)

	it('describes a reminder with its due time in the device\'s time zone', () => {
		const message = fired(task)
		assert.equal(message.title, 'Müll')
		assert.match(message.body, /^Fällig Do.*24.*15:00 · Haus$/)
		assert.equal(message.url, '/today?task=7')
		assert.match(fired(task, {...device, locale: 'en'}).body, /^Due Thu/)
	})

	it('leaves out the time of all-day tasks and the date of undated ones', () => {
		assert.doesNotMatch(fired({...task, due_date: '2026-12-23T23:00:00Z'}).body, /:/)
		assert.equal(fired({...task, due_date: '0001-01-01T00:00:00Z'}).body, 'Erinnerung · Haus')
		assert.equal(fired({...task, due_date: undefined}).body, 'Erinnerung · Haus')
	})

	it('sums up overdue tasks, unless the device does not want them', () => {
		const event = n => ({event_name: 'tasks.overdue', data: {
			tasks: Array.from({length: n}, (_, i) => ({id: i + 1, title: `T${i + 1}`, project_id: 3})),
			projects: {3: {title: 'Haus'}},
		}})
		assert.deepEqual(messageFor(event(5), device), {title: '5 überfällige Aufgaben', body: 'T1\nT2\nT3\nund 2 weitere', url: '/today', tag: 'overdue'})
		assert.deepEqual(messageFor(event(1), device), {title: 'T1', body: 'Überfällig · Haus', url: '/today?task=1', tag: 'overdue'})
		assert.equal(messageFor(event(5), {...device, overdue: false}), null)
		assert.equal(messageFor(event(0), device), null)
	})

	it('ignores other events', () => {
		assert.equal(messageFor({event_name: 'task.updated', data: {task}}, device), null)
		assert.equal(messageFor({}, device), null)
	})
})
