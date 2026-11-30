import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {
	caldavTokensCreate, caldavTokensDelete, caldavTokensList, userAvatarUpload, userDeletionCancel, userDeletionRequest,
	userExportDownload, userExportRequest, userExportStatus, userGetAvatarProvider, userSetAvatarProvider,
	userWebhooksCreate, userWebhooksDelete, userWebhooksEvents, userWebhooksList,
} from '../generated'
import {fetchAllPages} from '../pagination'
import {userKeys} from './user'

export const accountKeys = {
	caldav: ['settings', 'caldav'] as const,
	webhooks: ['settings', 'webhooks'] as const,
	webhookEvents: ['settings', 'webhook-events'] as const,
	export: ['settings', 'export'] as const,
	avatar: ['settings', 'avatar'] as const,
}

// --- CalDAV tokens -------------------------------------------------------------------------------

export const caldavTokensQuery = () => queryOptions({
	queryKey: accountKeys.caldav,
	queryFn: () => fetchAllPages(async page => (await caldavTokensList({query: {page}})).data),
})

export const createCaldavTokenMutationOptions = () => mutationOptions({
	mutationFn: async () => (await caldavTokensCreate()).data,
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.caldav}),
})

export const deleteCaldavTokenMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => {
		await caldavTokensDelete({path: {id}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.caldav}),
})

export const useCaldavTokens = () => useQuery(caldavTokensQuery())
export const useCreateCaldavToken = () => useMutation(createCaldavTokenMutationOptions())
export const useDeleteCaldavToken = () => useMutation(deleteCaldavTokenMutationOptions())

// --- webhooks ------------------------------------------------------------------------------------

export const webhooksQuery = () => queryOptions({
	queryKey: accountKeys.webhooks,
	queryFn: () => fetchAllPages(async page => (await userWebhooksList({query: {page}})).data),
})

export const webhookEventsQuery = () => queryOptions({
	queryKey: accountKeys.webhookEvents,
	queryFn: async () => ((await userWebhooksEvents()).data ?? []).slice().sort(),
	staleTime: 60 * 60_000,
})

export interface CreateWebhookInput {
	targetUrl: string
	events: string[]
	secret?: string
}

export const createWebhookMutationOptions = () => mutationOptions({
	mutationFn: async (input: CreateWebhookInput) =>
		(await userWebhooksCreate({body: {target_url: input.targetUrl, events: input.events, secret: input.secret || undefined}})).data,
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.webhooks}),
})

export const deleteWebhookMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => {
		await userWebhooksDelete({path: {webhook: id}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.webhooks}),
})

export const useWebhooks = () => useQuery(webhooksQuery())
export const useWebhookEvents = () => useQuery(webhookEventsQuery())
export const useCreateWebhook = () => useMutation(createWebhookMutationOptions())
export const useDeleteWebhook = () => useMutation(deleteWebhookMutationOptions())

// --- data export ---------------------------------------------------------------------------------

// No export yet answers with an error, which here just means "none".
export const exportStatusQuery = () => queryOptions({
	queryKey: accountKeys.export,
	queryFn: async () => {
		const res = await userExportStatus({throwOnError: false})
		return res.data?.id ? res.data : null
	},
})

export const requestExportMutationOptions = () => mutationOptions({
	mutationFn: async (password: string) => {
		await userExportRequest({body: {password}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.export}),
})

// The file is behind the login, so it is fetched and handed to the browser as a download.
export const downloadExportMutationOptions = () => mutationOptions({
	mutationFn: async (password: string) => {
		const blob = (await userExportDownload({body: {password}, parseAs: 'blob'})).data as Blob
		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = 'vikunja-export.zip'
		a.click()
		setTimeout(() => URL.revokeObjectURL(url), 10_000)
	},
})

export const useExportStatus = () => useQuery(exportStatusQuery())
export const useRequestExport = () => useMutation(requestExportMutationOptions())
export const useDownloadExport = () => useMutation(downloadExportMutationOptions())

// --- account deletion ----------------------------------------------------------------------------

export const requestDeletionMutationOptions = () => mutationOptions({
	mutationFn: async (password: string) => {
		await userDeletionRequest({body: {password}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: userKeys.current}),
})

export const cancelDeletionMutationOptions = () => mutationOptions({
	mutationFn: async (password: string) => {
		await userDeletionCancel({body: {password}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: userKeys.current}),
})

export const useRequestDeletion = () => useMutation(requestDeletionMutationOptions())
export const useCancelDeletion = () => useMutation(cancelDeletionMutationOptions())

// --- avatar --------------------------------------------------------------------------------------

export const avatarProviderQuery = () => queryOptions({
	queryKey: accountKeys.avatar,
	queryFn: async () => (await userGetAvatarProvider()).data.avatar_provider ?? 'default',
})

export const setAvatarProviderMutationOptions = () => mutationOptions({
	mutationFn: async (provider: string) => {
		await userSetAvatarProvider({body: {avatar_provider: provider}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.avatar}),
})

export const uploadAvatarMutationOptions = () => mutationOptions({
	mutationFn: async (file: File) => {
		await userAvatarUpload({body: {avatar: file}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: accountKeys.avatar}),
})

export const useAvatarProvider = () => useQuery(avatarProviderQuery())
export const useSetAvatarProvider = () => useMutation(setAvatarProviderMutationOptions())
export const useUploadAvatar = () => useMutation(uploadAvatarMutationOptions())
