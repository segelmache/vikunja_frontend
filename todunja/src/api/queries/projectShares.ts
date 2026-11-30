import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {projectTeamsCreate, projectTeamsDelete, projectTeamsList, projectTeamsUpdate, projectUsersCreate, projectUsersDelete, projectUsersList, projectUsersUpdate, projectsUsersSearch, sharesCreate, sharesDelete, sharesList, teamsList} from '../generated'
import {fetchAllPages} from '../pagination'
import {projectKeys} from './projects'

export const PERMISSION = {read: 0, write: 1, admin: 2} as const

export const shareKeys = {
	users: (projectId: number) => ['project-shares', projectId, 'users'] as const,
	teams: (projectId: number) => ['project-shares', projectId, 'teams'] as const,
	links: (projectId: number) => ['project-shares', projectId, 'links'] as const,
	myTeams: ['teams', 'mine'] as const,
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

// --- teams ---------------------------------------------------------------------------------

export const projectTeamSharesQuery = (projectId: number) => queryOptions({
	queryKey: shareKeys.teams(projectId),
	queryFn: () => fetchAllPages(async page => (await projectTeamsList({path: {project: projectId}, query: {page}})).data),
})

export const myTeamsQuery = () => queryOptions({
	queryKey: shareKeys.myTeams,
	queryFn: () => fetchAllPages(async page => (await teamsList({query: {page}})).data),
	staleTime: 60_000,
})

export const useProjectTeamShares = (projectId: () => number) => useQuery(() => projectTeamSharesQuery(projectId()))
export const useMyTeams = () => useQuery(myTeamsQuery())

interface TeamShareInput {projectId: number, teamId: number, permission: number}

export const addTeamShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, teamId, permission}: TeamShareInput) =>
		(await projectTeamsCreate({path: {project: projectId}, body: {team_id: teamId, permission}})).data,
	onSettled: (_d, _e, {projectId}, _r, {client}) => Promise.all([
		client.invalidateQueries({queryKey: shareKeys.teams(projectId)}),
		client.invalidateQueries({queryKey: projectKeys.all}),
	]),
})

export const updateTeamShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, teamId, permission}: TeamShareInput) =>
		(await projectTeamsUpdate({path: {project: projectId, team: teamId}, body: {team_id: teamId, permission}})).data,
	onSettled: (_d, _e, {projectId}, _r, {client}) => client.invalidateQueries({queryKey: shareKeys.teams(projectId)}),
})

export const removeTeamShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, teamId}: {projectId: number, teamId: number}) => {
		await projectTeamsDelete({path: {project: projectId, team: teamId}})
	},
	onSettled: (_d, _e, {projectId}, _r, {client}) => Promise.all([
		client.invalidateQueries({queryKey: shareKeys.teams(projectId)}),
		client.invalidateQueries({queryKey: projectKeys.all}),
	]),
})

export const useAddTeamShare = () => useMutation(addTeamShareMutationOptions())
export const useUpdateTeamShare = () => useMutation(updateTeamShareMutationOptions())
export const useRemoveTeamShare = () => useMutation(removeTeamShareMutationOptions())

// --- share links -----------------------------------------------------------------------------

export const projectLinkSharesQuery = (projectId: number) => queryOptions({
	queryKey: shareKeys.links(projectId),
	queryFn: () => fetchAllPages(async page => (await sharesList({path: {project: projectId}, query: {page}})).data),
})

export const useProjectLinkShares = (projectId: () => number) => useQuery(() => projectLinkSharesQuery(projectId()))

export const addLinkShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, name, permission}: {projectId: number, name: string, permission: number}) =>
		(await sharesCreate({path: {project: projectId}, body: {name, permission}})).data,
	onSettled: (_d, _e, {projectId}, _r, {client}) => client.invalidateQueries({queryKey: shareKeys.links(projectId)}),
})

export const removeLinkShareMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, shareId}: {projectId: number, shareId: number}) => {
		await sharesDelete({path: {project: projectId, share: shareId}})
	},
	onSettled: (_d, _e, {projectId}, _r, {client}) => client.invalidateQueries({queryKey: shareKeys.links(projectId)}),
})

export const useAddLinkShare = () => useMutation(addLinkShareMutationOptions())
export const useRemoveLinkShare = () => useMutation(removeLinkShareMutationOptions())

// Link shares open at /share/<hash>/auth on the instance's public URL.
export const linkShareUrl = (hash: string) => `${window.location.origin}/share/${hash}/auth`
