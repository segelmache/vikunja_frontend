import {computed, watch} from 'vue'
import {mutationOptions, useMutation} from '@tanstack/vue-query'
import {patchUserSettingsRead} from '../generated'
import type {UserInfoBody} from '../generated'
import {applyLocaleSetting, type LocaleSetting} from '@/i18n'
import {useCurrentUser, userKeys} from './user'

// The language lives in frontend_settings.todunja.locale, next to the view options.
type FrontendSettings = {todunja?: {locale?: unknown}} | undefined

const settingOf = (user: UserInfoBody | undefined): LocaleSetting => {
	const value = (user?.settings?.frontend_settings as FrontendSettings)?.todunja?.locale
	return value === 'de' || value === 'en' ? value : 'auto'
}

export const saveLocaleMutationOptions = () => mutationOptions({
	mutationFn: async (setting: LocaleSetting) => {
		const res = await patchUserSettingsRead({
			body: {frontend_settings: {todunja: {locale: setting}}} as never,
			headers: {'Content-Type': 'application/merge-patch+json'},
			throwOnError: false,
		})
		if (res.error && res.response?.status !== 304) {
			throw res.error
		}
	},
	onMutate: async (setting, {client}) => {
		await client.cancelQueries({queryKey: userKeys.current})
		const previous = client.getQueryData<UserInfoBody>(userKeys.current)
		client.setQueryData<UserInfoBody>(userKeys.current, current => {
			if (!current) {
				return current
			}
			const fs = (current.settings?.frontend_settings ?? {}) as NonNullable<FrontendSettings>
			return {...current, settings: {...current.settings, frontend_settings: {...fs, todunja: {...fs.todunja, locale: setting}}}} as UserInfoBody
		})
		return {previous}
	},
	onError: (_e, _s, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(userKeys.current, result.previous)
		}
	},
	onSettled: (_d, _e, _s, _r, {client}) => client.invalidateQueries({queryKey: userKeys.current, refetchType: 'none'}),
})

export function useLocaleSetting() {
	const {data: user} = useCurrentUser()
	const save = useMutation(saveLocaleMutationOptions())
	const setting = computed(() => settingOf(user.value))
	return {setting, set: (value: LocaleSetting) => save.mutate(value)}
}

// Applies the account's language once it is known (the remembered one is used until then).
export function useApplyLocale() {
	const {data: user} = useCurrentUser()
	watch(() => user.value ? settingOf(user.value) : undefined, setting => {
		if (setting) {
			applyLocaleSetting(setting)
		}
	}, {immediate: true})
}
