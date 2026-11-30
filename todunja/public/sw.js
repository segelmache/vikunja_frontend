// Todunja service worker: keeps the app shell available offline. Data is never cached here
// (the API is excluded); the app persists its own query cache.
const VERSION = 'v1'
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
