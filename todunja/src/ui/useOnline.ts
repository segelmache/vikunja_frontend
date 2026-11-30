import {onlineManager} from '@tanstack/vue-query'
import {onScopeDispose, ref} from 'vue'

// Follows the same signal TanStack Query uses to pause and resume requests.
export function useOnline() {
	const online = ref(onlineManager.isOnline())
	const stop = onlineManager.subscribe(value => online.value = value)
	onScopeDispose(stop)
	return online
}
