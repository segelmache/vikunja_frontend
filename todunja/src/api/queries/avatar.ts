import {queryOptions, useQuery} from '@tanstack/vue-query'
import {avatarGet} from '../generated'
import {useCurrentUser} from './user'

export const avatarKeys = {all: ['avatar'] as const}

const toDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
	const reader = new FileReader()
	reader.onload = () => resolve(reader.result as string)
	reader.onerror = () => reject(reader.error)
	reader.readAsDataURL(blob)
})

// The endpoint needs the session token, so an <img> cannot load it by address.
export const avatarQuery = (username: string) => queryOptions({
	queryKey: [...avatarKeys.all, username] as const,
	queryFn: async () => toDataUrl((await avatarGet({path: {username}, query: {size: 64}, parseAs: 'blob'})).data as Blob),
	staleTime: 60 * 60_000,
	enabled: username !== '',
})

export function useOwnAvatar() {
	const {data: user} = useCurrentUser()
	return useQuery(() => avatarQuery(user.value?.username ?? ''))
}
