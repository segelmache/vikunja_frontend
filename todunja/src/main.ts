import {createApp} from 'vue'
import {VueQueryPlugin, QueryClient, MutationCache, onlineManager} from '@tanstack/vue-query'
import App from './App.vue'
import {i18n} from './i18n'
import {router} from './router'
import {configureApiClient} from './api/http'
import {clearPersistedQueries, persistQueries} from './api/persist'
import {refreshPush} from './api/push'
import {setDefaultDueTime} from './domain/time'
import {showToast} from './ui/toast'
import './ui/tokens.css'

// Dates without a time are stored at 00:00 local time, which Todunja shows as all-day.
setDefaultDueTime('00:00')

const queryClient = new QueryClient({
	defaultOptions: {queries: {retry: 1, refetchOnWindowFocus: true}},
	mutationCache: new MutationCache({
		onError: error => showToast((error as {detail?: string}).detail ?? error.message, {kind: 'error'}),
	}),
})

// Starting the app while already offline fires no event, so tell TanStack Query explicitly.
onlineManager.setOnline(navigator.onLine)

persistQueries(queryClient)

configureApiClient(() => {
	queryClient.clear()
	clearPersistedQueries()
	void router.push({name: 'login'})
})

// The remembered language is applied before the first render; the account's setting follows once loaded.
document.documentElement.lang = i18n.global.locale.value

createApp(App).use(VueQueryPlugin, {queryClient}).use(router).use(i18n).mount('#app')

// The service worker keeps the app shell available offline (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
	window.addEventListener('load', () => {
		navigator.serviceWorker.register('/sw.js')
			.then(() => refreshPush())
			.catch(() => {
				// Without it the app works as before, just not offline and without notifications.
			})
	})
	// A tap on a notification while the app is open.
	navigator.serviceWorker.addEventListener('message', event => {
		if (event.data?.type === 'open') {
			const {pathname, search} = new URL(event.data.url, location.origin)
			void router.push(pathname + search)
		}
	})
}
