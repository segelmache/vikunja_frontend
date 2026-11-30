import {queryOptions, useQuery} from '@tanstack/vue-query'
import {tasksList} from '../generated'

export const searchTasksQuery = (text: string) => queryOptions({
	queryKey: ['search', text] as const,
	queryFn: async () => (await tasksList({query: {q: text, per_page: 30, sort_by: ['done', 'id'], order_by: ['asc', 'desc']}})).data.items ?? [],
	staleTime: 30_000,
})

export const useSearchTasks = (text: () => string) => useQuery(() => ({
	...searchTasksQuery(text()),
	enabled: text().length >= 2,
}))
