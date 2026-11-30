import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {projectUsersCreate, projectUsersDelete, projectUsersList, projectUsersUpdate, projectsUsersSearch} from '../generated'
import {fetchAllPages} from '../pagination'
import {projectKeys} from './projects'

export const PERMISSION = {read: 0, write: 1, admin: 2} as const

export const shareKeys = {
	users: (projectId: number) => ['project-shares', projectId, 'users'] as const,
	search: (projectId: number, q: string) => ['project-shares', projectId, 'search', q] as const,
}

export const projectSharesQuery = (projectId: number) => queryOptions({
	queryKey: shareKeys.users(projectId),
	queryFn: () => fetchAllPages(async page => (await projectUsersList({path: {project: projectId}, query: {page}})).data),
})

export const userSearchQuery = (projectId: number, q: string) => queryOptions({
	queryKey: shareKeys.search(projectId, q),
	queryFn: async () => (await projectsUsersSearch({path: {project: projectId}, query: {q}})).data.items ?? [],
	enabled: q.length >= 2,
	staleTime: 30_000,
})

export const useProjectShares = (projectId: () => number) => useQuery(() => projectSharesQuery(projectId()))
export const useUserSearch = (projectId: () => number, q: () => string) => useQuery(() => userSearchQuery(projectId(), q()))

interface ShareInput {projectId: number, username: string, permission: number}

const invalidate = (client: {invalidateQueries: (o: {queryKey: readonly unknown[]}) => Promise<void>}, projectId: number) =>
	Promise.all([
		client.invalidateQueries({queryKey: shareKeys.users(projectId)}),
		client.invalidateQueries({queryKey: projectKeys.all}),
	])

export const addShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, username, permission}: ShareInput) =>
		(await projectUsersCreate({path: {project: projectId}, body: {username, permission}})).data,
	onSettled: (_d, _e, {projectId}, _r, {client}) => invalidate(client, projectId),
})

export const updateShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, username, permission}: ShareInput) =>
		(await projectUsersUpdate({path: {project: projectId, user: username}, body: {username, permission}})).data,
	onSettled: (_d, _e, {projectId}, _r, {client}) => invalidate(client, projectId),
})

export const removeShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, username}: {projectId: number, username: string}) => {
		await projectUsersDelete({path: {project: projectId, user: username}})
	},
	onSettled: (_d, _e, {projectId}, _r, {client}) => invalidate(client, projectId),
})

export const useAddShare = () => useMutation(addShareMutationOptions())
export const useUpdateShare = () => useMutation(updateShareMutationOptions())
export const useRemoveShare = () => useMutation(removeShareMutationOptions())
