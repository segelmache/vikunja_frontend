import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {sessionsDelete, sessionsList, patchUserSettingsRead, userChangePassword, userTimezones, userUpdateEmail} from '../generated'
import type {UserInfoBody} from '../generated'
import {API_BASE_URL} from '../http'
import {fetchAllPages} from '../pagination'
import {extractFields, fallbackFields, placeFields} from '@/domain/settingsSchema'
import {userKeys} from './user'

export const settingsKeys = {
	schema: ['settings', 'schema'] as const,
	timezones: ['settings', 'timezones'] as const,
	sessions: ['settings', 'sessions'] as const,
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
