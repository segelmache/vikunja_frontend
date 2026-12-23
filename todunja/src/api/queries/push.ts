import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {disablePush, enablePush, fetchPushKey, readPushState, sendTestPush, setPushOverdue} from '../push'

export const pushKeys = {
	key: ['push', 'key'] as const,
	state: ['push', 'state'] as const,
}

export const pushKeyQuery = () => queryOptions({
	queryKey: pushKeys.key,
	queryFn: fetchPushKey,
	staleTime: 60 * 60_000,
})

// The permission can change in the browser's settings, so it is read again whenever the page is shown.
export const pushStateQuery = () => queryOptions({
	queryKey: pushKeys.state,
	queryFn: readPushState,
	staleTime: 0,
	networkMode: 'always',
})

export const setPushMutationOptions = () => mutationOptions({
	mutationFn: ({on, publicKey}: {on: boolean, publicKey: string}) => on ? enablePush(publicKey) : disablePush(),
	onSettled: (_d, _e, _v, _r, {client}) => client.invalidateQueries({queryKey: pushKeys.state}),
})

export const setPushOverdueMutationOptions = () => mutationOptions({
	mutationFn: setPushOverdue,
	onSettled: (_d, _e, _v, _r, {client}) => client.invalidateQueries({queryKey: pushKeys.state}),
})

export const testPushMutationOptions = () => mutationOptions({mutationFn: sendTestPush})

export const usePushKey = () => useQuery(pushKeyQuery())
export const usePushState = () => useQuery(pushStateQuery())
export const useSetPush = () => useMutation(setPushMutationOptions())
export const useSetPushOverdue = () => useMutation(setPushOverdueMutationOptions())
export const useTestPush = () => useMutation(testPushMutationOptions())
