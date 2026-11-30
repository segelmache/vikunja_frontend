import {queryOptions} from '@tanstack/vue-query'
import {projectViewsList} from '../generated'
import {fetchAllPages} from '../pagination'

export const sectionKeys = {
	views: (projectId: number) => ['project-views', projectId] as const,
	buckets: (projectId: number, viewId: number) => ['buckets', projectId, viewId] as const,
}

export const projectViewsQuery = (projectId: number) => queryOptions({
	queryKey: sectionKeys.views(projectId),
	queryFn: () => fetchAllPages(async page => (await projectViewsList({path: {project: projectId}, query: {page}})).data),
	staleTime: 5 * 60_000,
})
