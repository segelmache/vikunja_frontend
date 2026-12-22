import {computed} from 'vue'
import {mutationOptions, queryOptions, useMutation, useQuery, type QueryClient} from '@tanstack/vue-query'
import {filtersCreate, filtersDelete, filtersRead, filtersUpdate, patchUserSettingsRead, projectTasksList} from '../generated'
import type {SavedFilter, SavedFilterReadBody, Task, UserInfoBody} from '../generated'
import {fetchAllPages} from '../pagination'
import {isShareView} from '../session'
import {completedSince, openOrRecentlyDone} from '@/domain/dates'
import {matchesFilter, parseFilterQuery, toVikunjaFilter, type FilterContext, type FilterNode} from '@/domain/filterQuery'
import {filterProjectId, savedFilterId} from '@/domain/filters'
import {useLabels} from './labels'
import {projectKeys, projectsQuery, useProjects} from './projects'
import {taskKeys, useOpenTasks} from './tasks'
import {useCurrentUser, userKeys} from './user'

export const filterKeys = {
	all: ['filters'] as const,
	list: () => [...filterKeys.all, 'list'] as const,
}

// Vikunja has no list of saved filters: they appear among the projects, without their query.
export const filtersQuery = () => queryOptions({
	queryKey: filterKeys.list(),
	queryFn: async ({client}) => {
		const projects = await client.fetchQuery(projectsQuery())
		const ids = projects.map(p => savedFilterId(p.id)).filter(id => id > 0).sort((a, b) => a - b)
		return Promise.all(ids.map(async id => (await filtersRead({path: {filter: id}})).data))
	},
	staleTime: 5 * 60_000,
	enabled: !isShareView(),
})

export const useFilters = () => useQuery(filtersQuery())

// --- what Vikunja does not store --------------------------------------------------------------------

// Vikunja's filters have no colour and only its own query language. Both live in
// frontend_settings.todunja.filters[<id>], together with the translation that was saved: if
// another client changed the filter since, the texts differ and the query here is outdated.
export interface FilterExtras {
	color: string
	query: string
	translated: string
}

type FrontendSettings = {todunja?: {filters?: Record<string, Partial<FilterExtras>>}} | undefined

const extrasOf = (user: UserInfoBody | undefined) =>
	(user?.settings?.frontend_settings as FrontendSettings)?.todunja?.filters

async function saveExtras(client: QueryClient, id: number, extras: FilterExtras | null): Promise<void> {
	const res = await patchUserSettingsRead({
		body: {frontend_settings: {todunja: {filters: {[id]: extras}}}} as never,
		headers: {'Content-Type': 'application/merge-patch+json'},
		// An unchanged patch comes back as an empty 304, which is not a failure.
		throwOnError: false,
	})
	if (res.error && res.response?.status !== 304) {
		throw res.error
	}
	await client.invalidateQueries({queryKey: userKeys.current})
}

export type AppFilter = SavedFilterReadBody & {
	id: number
	color: string
	// What the user edits: the Todoist-style query, or Vikunja's own for filters made elsewhere.
	query: string
	// Set when Todunja can evaluate the query itself; otherwise the server does.
	node?: FilterNode
}

function toAppFilter(filter: SavedFilterReadBody, extras: Partial<FilterExtras> | undefined, ctx: FilterContext): AppFilter {
	const stored = filter.filters?.filter ?? ''
	const base = {...filter, id: filter.id!, color: extras?.color ?? '', query: stored}
	if (!extras?.query || extras.translated !== stored) {
		return base
	}
	try {
		return {...base, query: extras.query, node: parseFilterQuery(extras.query, ctx)}
	} catch {
		// A label or project was renamed or removed. The saved translation uses ids and still works.
		return {...base, query: extras.query}
	}
}

export function useFilterContext() {
	const {data: labels} = useLabels()
	const {data: projects} = useProjects()
	return computed<FilterContext | undefined>(() => labels.value && projects.value ? {labels: labels.value, projects: projects.value} : undefined)
}

export function useAppFilters() {
	const {data: filters, isPending} = useFilters()
	const {data: user} = useCurrentUser()
	const context = useFilterContext()
	const data = computed(() => context.value && user.value && filters.value?.map(f => toAppFilter(f, extrasOf(user.value)?.[String(f.id)], context.value!)))
	return {filters: data, isPending}
}

// --- tasks of a filter ------------------------------------------------------------------------------

const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export const filterTasksQuery = (filterId: number, withDone = false) => queryOptions({
	queryKey: [...taskKeys.lists(), 'filter', filterId, withDone ? 'with-done' : 'open'] as const,
	queryFn: () => fetchAllPages(async page => (await projectTasksList({
		path: {project: filterProjectId(filterId)},
		query: {
			page,
			filter: withDone ? openOrRecentlyDone(completedSince()) : 'done = false',
			filter_timezone: timezone(),
			expand: ['comment_count'],
			sort_by: ['due_date', 'id'],
			order_by: ['asc', 'asc'],
		},
	})).data),
})

export function useFilterTasks(filter: () => AppFilter | undefined, withDone: () => boolean = () => false) {
	const local = computed(() => !!filter()?.node)
	const all = useOpenTasks(withDone, () => local.value)
	const remote = useQuery(() => ({
		...filterTasksQuery(filter()?.id ?? 0, withDone()),
		enabled: !!filter() && !local.value,
	}))

	const data = computed<Task[] | undefined>(() => {
		const node = filter()?.node
		if (!node) {
			return remote.data.value
		}
		const now = new Date()
		return all.data.value?.filter(t => matchesFilter(node, t, now))
	})
	return {data, isPending: computed(() => data.value === undefined)}
}

// --- mutations --------------------------------------------------------------------------------------

export interface FilterFields {
	title: string
	description: string
	is_favorite: boolean
	color: string
	query: string
	// The parsed query; without it `query` is taken as Vikunja's own filter language.
	node?: FilterNode
}

function split({color, query, node, ...fields}: FilterFields, existing?: SavedFilter) {
	// Sort order and search of a filter made elsewhere are kept.
	const {filter, filter_include_nulls} = node
		? toVikunjaFilter(node)
		: {filter: query, filter_include_nulls: existing?.filters?.filter_include_nulls ?? false}
	const body = {...fields, filters: {...existing?.filters, filter, filter_include_nulls}}
	const extras: FilterExtras = {color, query: node ? query : '', translated: filter}
	return {body, extras}
}

const refresh = async (client: QueryClient) => {
	await client.invalidateQueries({queryKey: projectKeys.all})
	await Promise.all([
		client.invalidateQueries({queryKey: filterKeys.all}),
		client.invalidateQueries({queryKey: [...taskKeys.lists(), 'filter']}),
	])
}

export const createFilterMutationOptions = () => mutationOptions({
	mutationFn: async (fields: FilterFields, {client}) => {
		const {body, extras} = split(fields)
		const created = (await filtersCreate({body})).data
		await saveExtras(client, created.id!, extras)
		return created
	},
	onSettled: (_d, _e, _f, _r, {client}) => refresh(client),
})

export const updateFilterMutationOptions = () => mutationOptions({
	mutationFn: async ({filter, fields}: {filter: AppFilter, fields: FilterFields}, {client}) => {
		const {body, extras} = split(fields, filter)
		await filtersUpdate({path: {filter: filter.id}, body})
		await saveExtras(client, filter.id, extras)
	},
	onSettled: (_d, _e, _i, _r, {client}) => refresh(client),
})

// Only the star; the query stays untouched even if it can no longer be parsed.
export const favoriteFilterMutationOptions = () => mutationOptions({
	mutationFn: async ({filter, favorite}: {filter: AppFilter, favorite: boolean}) => {
		await filtersUpdate({path: {filter: filter.id}, body: {
			title: filter.title,
			description: filter.description,
			filters: filter.filters,
			is_favorite: favorite,
		}})
	},
	onSettled: (_d, _e, _i, _r, {client}) => refresh(client),
})

export const deleteFilterMutationOptions = () => mutationOptions({
	mutationFn: async (id: number, {client}) => {
		await filtersDelete({path: {filter: id}})
		await saveExtras(client, id, null)
	},
	onSettled: (_d, _e, _i, _r, {client}) => refresh(client),
})

export const useCreateFilter = () => useMutation(createFilterMutationOptions())
export const useUpdateFilter = () => useMutation(updateFilterMutationOptions())
export const useFavoriteFilter = () => useMutation(favoriteFilterMutationOptions())
export const useDeleteFilter = () => useMutation(deleteFilterMutationOptions())
