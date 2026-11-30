import {queryOptions, useQuery} from '@tanstack/vue-query'
import {projectsList} from '../generated'
import type {Project} from '../generated'

export const projectKeys = {
	all: ['projects'] as const,
	list: () => [...projectKeys.all, 'list'] as const,
}

// Sidebar needs the whole tree, so sweep all pages (server caps per_page itself).
async function fetchAllProjects(): Promise<Project[]> {
	const items: Project[] = []
	let page = 1
	let totalPages = 1
	do {
		const {data} = await projectsList({query: {page}})
		items.push(...(data.items ?? []))
		totalPages = data.total_pages ?? 1
		page++
	} while (page <= totalPages)
	return items
}

export const projectsQuery = () => queryOptions({
	queryKey: projectKeys.list(),
	queryFn: fetchAllProjects,
	staleTime: 60_000,
})

export const useProjects = () => useQuery(projectsQuery())
