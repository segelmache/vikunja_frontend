import {queryOptions, useQuery} from '@tanstack/vue-query'
import {projectsList} from '../generated'
import {fetchAllPages} from '../pagination'

export const projectKeys = {
	all: ['projects'] as const,
	list: () => [...projectKeys.all, 'list'] as const,
}

export const projectsQuery = () => queryOptions({
	queryKey: projectKeys.list(),
	queryFn: () => fetchAllPages(async page => (await projectsList({query: {page}})).data),
	staleTime: 60_000,
})

export const useProjects = () => useQuery(projectsQuery())
