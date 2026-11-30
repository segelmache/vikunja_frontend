import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {projectsCreate, projectsDelete, projectsList, projectsRestore, projectsUpdate} from '../generated'
import type {Project} from '../generated'
import {fetchAllPages} from '../pagination'
import {isShareView} from '../session'

export const projectKeys = {
	all: ['projects'] as const,
	list: () => [...projectKeys.all, 'list'] as const,
	archived: () => [...projectKeys.all, 'archived'] as const,
}

export const projectsQuery = () => queryOptions({
	queryKey: projectKeys.list(),
	queryFn: () => fetchAllPages(async page => (await projectsList({query: {page}})).data),
	staleTime: 60_000,
	enabled: !isShareView(),
})

export const archivedProjectsQuery = () => queryOptions({
	queryKey: projectKeys.archived(),
	queryFn: async () => (await fetchAllPages(async page => (await projectsList({query: {page, is_archived: true}})).data))
		.filter(p => p.is_archived),
})

export const useProjects = () => useQuery(projectsQuery())
export const useArchivedProjects = () => useQuery(archivedProjectsQuery())

// --- mutations -----------------------------------------------------------------------------

export interface ProjectFields {
	title: string
	hex_color?: string
	parent_project_id?: number | null
	is_favorite?: boolean
}

export const createProjectMutationOptions = () => mutationOptions({
	mutationFn: async (fields: ProjectFields) => (await projectsCreate({body: {
		title: fields.title,
		hex_color: fields.hex_color,
		parent_project_id: fields.parent_project_id ?? undefined,
		is_favorite: fields.is_favorite,
	}})).data,
	onSettled: (_data, _err, _fields, _result, {client}) => client.invalidateQueries({queryKey: projectKeys.all}),
})

// PUT replaces the project, so the full project is sent with the changed fields on top.
export const updateProjectMutationOptions = () => mutationOptions({
	mutationFn: async ({project, changes}: {project: Project, changes: Partial<Project>}) =>
		(await projectsUpdate({path: {id: project.id!}, body: {...project, ...changes} as never})).data,
	onMutate: async ({project, changes}, {client}) => {
		await client.cancelQueries({queryKey: projectKeys.list()})
		const previous = client.getQueryData<Project[]>(projectKeys.list())
		client.setQueryData<Project[]>(projectKeys.list(), current =>
			current?.map(p => p.id === project.id ? {...p, ...changes} : p))
		return {previous}
	},
	onError: (_err, _input, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(projectKeys.list(), result.previous)
		}
	},
	onSettled: (_data, _err, _input, _result, {client}) => client.invalidateQueries({queryKey: projectKeys.all}),
})

export const deleteProjectMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => {
		await projectsDelete({path: {id}})
	},
	onSettled: (_data, _err, _id, _result, {client}) => client.invalidateQueries({queryKey: projectKeys.all}),
})

export const restoreProjectMutationOptions = () => mutationOptions({
	mutationFn: async (id: number) => (await projectsRestore({path: {id}})).data,
	onSettled: (_data, _err, _id, _result, {client}) => client.invalidateQueries({queryKey: projectKeys.all}),
})

export const useCreateProject = () => useMutation(createProjectMutationOptions())
export const useUpdateProject = () => useMutation(updateProjectMutationOptions())
export const useDeleteProject = () => useMutation(deleteProjectMutationOptions())
export const useRestoreProject = () => useMutation(restoreProjectMutationOptions())
