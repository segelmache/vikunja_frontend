import {useRouter} from 'vue-router'
import {useQueryClient} from '@tanstack/vue-query'
import {logout} from '@/api/auth'
import {clearPersistedQueries} from '@/api/persist'
import {disablePush} from '@/api/push'

export function useSignOut() {
	const router = useRouter()
	const queryClient = useQueryClient()

	async function signOut() {
		// Task titles must not show up on a device after signing out. Being offline must not prevent signing out.
		await disablePush().catch(() => {})
		await logout()
		queryClient.clear()
		clearPersistedQueries()
		await router.push({name: 'login'})
	}

	return {signOut}
}
