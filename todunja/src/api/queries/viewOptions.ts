import {computed} from 'vue'
import {mutationOptions, useMutation} from '@tanstack/vue-query'
import {patchUserSettingsRead} from '../generated'
import type {UserInfoBody} from '../generated'
import {isDefault, resolveOptions, type ViewOptions} from '@/domain/viewOptions'
import {useCurrentUser, userKeys} from './user'

// Per-view display options live in frontend_settings.todunja.views[<view key>], so the
// classic frontend's own settings are untouched. Merge patch nests, so a patch for one
// view never overwrites another (even from a second device).
type FrontendSettings = {todunja?: {views?: Record<string, unknown>}} | undefined

const viewsOf = (user: UserInfoBody | undefined) =>
	(user?.settings?.frontend_settings as FrontendSettings)?.todunja?.views

export interface SaveViewOptionsInput {
	key: string
	// null removes the stored options, which restores the defaults.
	options: ViewOptions | null
}

export const saveViewOptionsMutationOptions = () => mutationOptions({
	mutationFn: async ({key, options}: SaveViewOptionsInput) => {
		const res = await patchUserSettingsRead({
			body: {frontend_settings: {todunja: {views: {[key]: options}}}} as never,
			headers: {'Content-Type': 'application/merge-patch+json'},
			// An unchanged patch comes back as an empty 304, which is not a failure.
			throwOnError: false,
		})
		if (res.error && res.response?.status !== 304) {
			throw res.error
		}
	},
	onMutate: async ({key, options}, {client}) => {
		await client.cancelQueries({queryKey: userKeys.current})
		const previous = client.getQueryData<UserInfoBody>(userKeys.current)
		client.setQueryData<UserInfoBody>(userKeys.current, current => {
			if (!current) {
				return current
			}
			const fs = (current.settings?.frontend_settings ?? {}) as NonNullable<FrontendSettings>
			const views = {...fs.todunja?.views}
			if (options) {
				views[key] = options
			} else {
				delete views[key]
			}
			return {...current, settings: {...current.settings, frontend_settings: {...fs, todunja: {...fs.todunja, views}}}} as UserInfoBody
		})
		return {previous}
	},
	onError: (_err, _input, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(userKeys.current, result.previous)
		}
	},
	onSettled: (_data, _err, _input, _result, {client}) => client.invalidateQueries({queryKey: userKeys.current, refetchType: 'none'}),
})

export function useViewOptions(viewKey: () => string) {
	const {data: user} = useCurrentUser()
	const save = useMutation(saveViewOptionsMutationOptions())

	const options = computed(() => resolveOptions(viewKey(), viewsOf(user.value)?.[viewKey()]))
	const customized = computed(() => !isDefault(viewKey(), options.value))

	return {
		options,
		customized,
		update: (patch: Partial<ViewOptions>) => save.mutate({key: viewKey(), options: {...options.value, ...patch}}),
		reset: () => save.mutate({key: viewKey(), options: null}),
	}
}
