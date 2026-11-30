import {queryOptions, useQuery} from '@tanstack/vue-query'
import {userShow} from '../generated'
import {isShareView} from '../session'

export const userKeys = {current: ['user', 'current'] as const}

export const currentUserQuery = () => queryOptions({
	queryKey: userKeys.current,
	queryFn: async () => (await userShow()).data,
	staleTime: 5 * 60_000,
	enabled: !isShareView(),
})

export const useCurrentUser = () => useQuery(currentUserQuery())
