import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {
	patchUserSettingsRead, sessionsDelete, sessionsList, tokenRoutes, tokensCreate, tokensDelete, tokensList,
	totpDisable, totpEnable, totpEnroll, totpGet, totpQrcode, userChangePassword, userTimezones, userUpdateEmail,
} from '../generated'
import type {UserInfoBody} from '../generated'
import {API_BASE_URL} from '../http'
import {fetchAllPages} from '../pagination'
import {extractFields, fallbackFields, placeFields} from '@/domain/settingsSchema'
import {userKeys} from './user'

export const settingsKeys = {
	schema: ['settings', 'schema'] as const,
	timezones: ['settings', 'timezones'] as const,
	sessions: ['settings', 'sessions'] as const,
	tokens: ['settings', 'tokens'] as const,
	routes: ['settings', 'token-routes'] as const,
	totp: ['settings', 'totp'] as const,
}

// The server describes its own settings; reading that description is what keeps this page
// in step with Vikunja updates. Without it (offline, old server) the known fields still work.
export const settingsFieldsQuery = () => queryOptions({
	queryKey: settingsKeys.schema,
	queryFn: async () => {
		try {
			const res = await fetch(`${API_BASE_URL}/openapi.json`, {headers: {Accept: 'application/json'}})
			if (res.ok) {
				const fields = extractFields(await res.json())
				if (fields) {
					return {fields, fromServer: true}
				}
			}
		} catch {
			// Falls through to the built-in list.
		}
		return {fields: fallbackFields(), fromServer: false}
	},
	staleTime: 60 * 60_000,
	select: data => ({placed: placeFields(data.fields), fromServer: data.fromServer}),
})

export const useSettingsFields = () => useQuery(settingsFieldsQuery())

export const timezonesQuery = () => queryOptions({
	queryKey: settingsKeys.timezones,
	queryFn: async () => ((await userTimezones()).data ?? []).slice().sort(),
	staleTime: Infinity,
})

export const useTimezones = () => useQuery(timezonesQuery())

// --- general settings --------------------------------------------------------------------------

export interface SaveSettingInput {
	key: string
	value: string | number | boolean | null
}

// One field at a time as a merge patch: a second device's change to another field is never overwritten.
export const saveSettingMutationOptions = () => mutationOptions({
	mutationFn: async ({key, value}: SaveSettingInput) => {
		const res = await patchUserSettingsRead({
			body: {[key]: value} as never,
			headers: {'Content-Type': 'application/merge-patch+json'},
			// An unchanged patch comes back as an empty 304, which is not a failure.
			throwOnError: false,
		})
		if (res.error && res.response?.status !== 304) {
			throw res.error
		}
	},
	onMutate: async ({key, value}, {client}) => {
		await client.cancelQueries({queryKey: userKeys.current})
		const previous = client.getQueryData<UserInfoBody>(userKeys.current)
		client.setQueryData<UserInfoBody>(userKeys.current, current =>
			current ? {...current, settings: {...current.settings, [key]: value}} as UserInfoBody : current)
		return {previous}
	},
	onError: (_e, _s, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(userKeys.current, result.previous)
		}
	},
	onSettled: (_d, _e, _s, _r, {client}) => client.invalidateQueries({queryKey: userKeys.current}),
})

export const useSaveSetting = () => useMutation(saveSettingMutationOptions())

// --- account -------------------------------------------------------------------------------------

export const changePasswordMutationOptions = () => mutationOptions({
	mutationFn: async (input: {oldPassword: string, newPassword: string}) => {
		await userChangePassword({body: {old_password: input.oldPassword, new_password: input.newPassword}})
	},
})

export const changeEmailMutationOptions = () => mutationOptions({
	mutationFn: async (input: {newEmail: string, password: string}) => {
		await userUpdateEmail({body: {new_email: input.newEmail, password: input.password}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: userKeys.current}),
})

export const useChangePassword = () => useMutation(changePasswordMutationOptions())
export const useChangeEmail = () => useMutation(changeEmailMutationOptions())

// --- sessions ------------------------------------------------------------------------------------

export const sessionsQuery = () => queryOptions({
	queryKey: settingsKeys.sessions,
	queryFn: () => fetchAllPages(async page => (await sessionsList({query: {page}})).data),
})

export const deleteSessionMutationOptions = () => mutationOptions({
	mutationFn: async (id: string) => {
		await sessionsDelete({path: {session: id}})
	},
	onSuccess: (_d, _id, _r, {client}) => client.invalidateQueries({queryKey: settingsKeys.sessions}),
})

export const useSessions = () => useQuery(sessionsQuery())
export const useDeleteSession = () => useMutation(deleteSessionMutationOptions())

// --- API tokens ----------------------------------------------------------------------------------

export const tokensQuery = () => queryOptions({
	queryKey: settingsKeys.tokens,
	queryFn: () => fetchAllPages(async page => (await tokensList({query: {page}})).data),
})

// {group: {permission: route}}: what a token may be allowed to do.
export const tokenRoutesQuery = () => queryOptions({
	queryKey: settingsKeys.routes,
	queryFn: async () => (await tokenRoutes()).data,
	staleTime: 60 * 60_000,
})

export interface CreateTokenInput {
	title: string
	expiresAt: string
	permissions: Record<string, string[]>
	// A bot's id makes the token belong to that bot; omitted it is the user's own.
	ownerId?: number
}

export const createTokenMutationOptions = () => mutationOptions({
	mutationFn: async (input: CreateTokenInput) =>
		(await tokensCreate({body: {title: input.title, expires_at: input.expiresAt, permissions: input.permissions, owner_id: input.ownerId}})).data,
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: settingsKeys.tokens}),
})

export const deleteTokenMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => {
		await tokensDelete({path: {id}})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: settingsKeys.tokens}),
})

export const useTokens = () => useQuery(tokensQuery())
export const useTokenRoutes = () => useQuery(tokenRoutesQuery())
export const useCreateToken = () => useMutation(createTokenMutationOptions())
export const useDeleteToken = () => useMutation(deleteTokenMutationOptions())

// --- two-factor authentication -------------------------------------------------------------------

// Not enrolled answers with an error, which here just means "off".
export const totpQuery = () => queryOptions({
	queryKey: settingsKeys.totp,
	queryFn: async () => {
		const res = await totpGet({throwOnError: false})
		return res.data ?? null
	},
})

export const enrollTotpMutationOptions = () => mutationOptions({
	mutationFn: async (password: string) => (await totpEnroll({body: {password}})).data,
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: settingsKeys.totp}),
})

export const enableTotpMutationOptions = () => mutationOptions({
	mutationFn: async (input: {passcode: string, password: string}) => {
		await totpEnable({body: input})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: settingsKeys.totp}),
})

export const disableTotpMutationOptions = () => mutationOptions({
	mutationFn: async (input: {password: string, totp_passcode: string}) => {
		await totpDisable({body: input})
	},
	onSuccess: (_d, _v, _r, {client}) => client.invalidateQueries({queryKey: settingsKeys.totp}),
})

// The QR code is an image behind the login, so it is fetched and shown from an object URL.
export const totpQrcodeQuery = (enabled: () => boolean) => queryOptions({
	queryKey: [...settingsKeys.totp, 'qrcode'] as const,
	queryFn: async () => URL.createObjectURL((await totpQrcode({parseAs: 'blob'})).data as Blob),
	enabled,
	staleTime: Infinity,
	gcTime: 0,
})

export const useTotp = () => useQuery(totpQuery())
export const useEnrollTotp = () => useMutation(enrollTotpMutationOptions())
export const useEnableTotp = () => useMutation(enableTotpMutationOptions())
export const useDisableTotp = () => useMutation(disableTotpMutationOptions())
