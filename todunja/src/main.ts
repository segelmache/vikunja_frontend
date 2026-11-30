import {createApp} from 'vue'
import {VueQueryPlugin, QueryClient} from '@tanstack/vue-query'
import App from './App.vue'
import {router} from './router'
import {configureApiClient} from './api/http'
import './ui/tokens.css'

const queryClient = new QueryClient({
	defaultOptions: {queries: {retry: 1, refetchOnWindowFocus: true}},
})

configureApiClient(() => {
	queryClient.clear()
	void router.push({name: 'login'})
})

createApp(App).use(VueQueryPlugin, {queryClient}).use(router).mount('#app')
