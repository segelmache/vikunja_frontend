// Todunja service worker: keeps the app shell available offline. Data is never cached here
// (the API is excluded); the app persists its own query cache.
const VERSION = 'v2'
const SHELL = `todunja-shell-${VERSION}`
const ASSETS = `todunja-assets-${VERSION}`

self.addEventListener('install', event => {
	event.waitUntil(caches.open(SHELL).then(cache => cache.add('/')).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
	event.waitUntil(
		caches.keys()
			.then(keys => Promise.all(keys.filter(k => ![SHELL, ASSETS].includes(k)).map(k => caches.delete(k))))
			.then(() => self.clients.claim()),
	)
})

self.addEventListener('fetch', event => {
	const request = event.request
	const url = new URL(request.url)
	if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
		return
	}

	// Pages: network first, the cached shell when offline (single-page app, any route).
	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request)
				.then(response => {
					const copy = response.clone()
					void caches.open(SHELL).then(cache => cache.put('/', copy))
					return response
				})
				.catch(() => caches.match('/').then(hit => hit ?? Response.error())),
		)
		return
	}

	// Built files have content hashes in their names: cache first.
	if (url.pathname.startsWith('/assets/') || /\.(png|svg|webmanifest|ico)$/.test(url.pathname)) {
		event.respondWith(
			caches.match(request).then(hit => hit ?? fetch(request).then(response => {
				if (response.ok) {
					const copy = response.clone()
					void caches.open(ASSETS).then(cache => cache.put(request, copy))
				}
				return response
			})),
		)
	}
})

// Notifications from Todunja's push service. Every push must show one: Safari withdraws the permission otherwise.
self.addEventListener('push', event => {
	let message = {}
	try {
		message = event.data?.json() ?? {}
	} catch {
		// Shown with the fallback below.
	}
	event.waitUntil(self.registration.showNotification(message.title ?? 'Todonja', {
		body: message.body,
		tag: message.tag,
		renotify: Boolean(message.tag),
		icon: '/icon-192.png',
		data: {url: message.url ?? '/'},
	}))
})

// A tap opens the task, in the app's window if there is one.
self.addEventListener('notificationclick', event => {
	event.notification.close()
	const url = new URL(event.notification.data?.url ?? '/', self.location.origin).href
	event.waitUntil((async () => {
		const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true})
		const open = windows.find(w => w.focused) ?? windows[0]
		if (!open) {
			return self.clients.openWindow(url)
		}
		// The app changes the page itself; reloading would drop unsaved input.
		open.postMessage({type: 'open', url})
		await open.focus()
	})())
})
