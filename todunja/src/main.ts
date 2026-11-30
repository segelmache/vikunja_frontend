import {createApp} from 'vue'
import {VueQueryPlugin, QueryClient, MutationCache} from '@tanstack/vue-query'
import App from './App.vue'
import {i18n} from './i18n'
import {router} from './router'
import {configureApiClient} from './api/http'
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

configureApiClient(() => {
	queryClient.clear()
	void router.push({name: 'login'})
})

// The remembered language is applied before the first render; the account's setting follows once loaded.
document.documentElement.lang = i18n.global.locale.value

createApp(App).use(VueQueryPlugin, {queryClient}).use(router).use(i18n).mount('#app')
