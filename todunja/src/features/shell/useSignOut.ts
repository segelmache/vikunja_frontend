import {useRouter} from 'vue-router'
import {useQueryClient} from '@tanstack/vue-query'
import {logout} from '@/api/auth'

export function useSignOut() {
	const router = useRouter()
	const queryClient = useQueryClient()

	async function signOut() {
		await logout()
		queryClient.clear()
		await router.push({name: 'login'})
	}

	return {signOut}
}
