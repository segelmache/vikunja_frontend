import {useRouter} from 'vue-router'
import {useQueryClient} from '@tanstack/vue-query'
import {logout} from '@/api/auth'
import {clearPersistedQueries} from '@/api/persist'

export function useSignOut() {
	const router = useRouter()
	const queryClient = useQueryClient()

	async function signOut() {
		await logout()
		queryClient.clear()
		clearPersistedQueries()
		await router.push({name: 'login'})
	}

	return {signOut}
}
