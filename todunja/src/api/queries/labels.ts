import {queryOptions, useQuery} from '@tanstack/vue-query'
import {labelsList} from '../generated'
import {fetchAllPages} from '../pagination'

export const labelKeys = {
	all: ['labels'] as const,
	list: () => [...labelKeys.all, 'list'] as const,
}

export const labelsQuery = () => queryOptions({
	queryKey: labelKeys.list(),
	queryFn: () => fetchAllPages(async page => (await labelsList({query: {page}})).data),
	staleTime: 5 * 60_000,
})

export const useLabels = () => useQuery(labelsQuery())
