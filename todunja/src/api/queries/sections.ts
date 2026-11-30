import {computed} from 'vue'
import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {bucketsCreate, bucketsDelete, bucketsList, bucketsUpdate, taskBucketUpdate} from '../generated'
import type {Bucket, ProjectView, Task} from '../generated'
import {fetchAllPages} from '../pagination'
import {toSections, type Section} from '@/domain/sections'
import {taskKeys} from './tasks'

import {projectViewsQuery, sectionKeys} from './projectViews'

export {projectViewsQuery, sectionKeys}

export const bucketsQuery = (projectId: number, viewId: number) => queryOptions({
	queryKey: sectionKeys.buckets(projectId, viewId),
	queryFn: () => fetchAllPages(async page => (await bucketsList({path: {project: projectId, view: viewId}, query: {page}})).data),
})

// Sections only exist where the Kanban view lets tasks be moved by hand.
export const sectionView = (views: ProjectView[] | undefined): ProjectView | undefined =>
	views?.find(v => v.view_kind === 'kanban' && v.bucket_configuration_mode === 'manual')

export function useProjectSections(projectId: () => number | undefined) {
	const views = useQuery(() => ({...projectViewsQuery(projectId() ?? 0), enabled: !!projectId()}))
	const view = computed(() => sectionView(views.data.value))
	const buckets = useQuery(() => ({
		...bucketsQuery(projectId() ?? 0, view.value?.id ?? 0),
		enabled: !!projectId() && !!view.value?.id,
	}))
	const sections = computed<Section[]>(() => view.value ? toSections(buckets.data.value ?? [], view.value) : [])

	return {
		view,
		sections,
		viewId: computed(() => view.value?.id),
		// True once we know whether this project has sections at all.
		isPending: computed(() => views.isPending.value || (!!view.value && buckets.isPending.value)),
	}
}

// --- mutations -----------------------------------------------------------------------------------
export interface SectionTarget {
	projectId: number
	viewId: number
}

export const createSectionMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, viewId, title}: SectionTarget & {title: string}) =>
		(await bucketsCreate({path: {project: projectId, view: viewId}, body: {title}})).data,
	onSettled: (_data, _err, {projectId, viewId}, _result, {client}) =>
		client.invalidateQueries({queryKey: sectionKeys.buckets(projectId, viewId)}),
})

export const renameSectionMutationOptions = () => mutationOptions({
	// PUT replaces the bucket, so send it whole and change only the title.
	mutationFn: async ({projectId, viewId, bucket, title}: SectionTarget & {bucket: Bucket, title: string}) =>
		(await bucketsUpdate({path: {project: projectId, view: viewId, bucket: bucket.id!}, body: {...bucket, title}})).data,
	onMutate: async ({projectId, viewId, bucket, title}, {client}) => {
		await client.cancelQueries({queryKey: sectionKeys.buckets(projectId, viewId)})
		const previous = client.getQueryData<Bucket[]>(sectionKeys.buckets(projectId, viewId))
		client.setQueryData<Bucket[]>(sectionKeys.buckets(projectId, viewId), current =>
			current?.map(b => b.id === bucket.id ? {...b, title} : b))
		return {previous}
	},
	onError: (_err, {projectId, viewId}, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(sectionKeys.buckets(projectId, viewId), result.previous)
		}
	},
	onSettled: (_data, _err, {projectId, viewId}, _result, {client}) =>
		client.invalidateQueries({queryKey: sectionKeys.buckets(projectId, viewId)}),
})

export const moveSectionMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, viewId, bucket, position}: SectionTarget & {bucket: Bucket, position: number}) =>
		(await bucketsUpdate({path: {project: projectId, view: viewId, bucket: bucket.id!}, body: {...bucket, position}})).data,
	onMutate: async ({projectId, viewId, bucket, position}, {client}) => {
		await client.cancelQueries({queryKey: sectionKeys.buckets(projectId, viewId)})
		const previous = client.getQueryData<Bucket[]>(sectionKeys.buckets(projectId, viewId))
		client.setQueryData<Bucket[]>(sectionKeys.buckets(projectId, viewId), current =>
			current?.map(b => b.id === bucket.id ? {...b, position} : b))
		return {previous}
	},
	onError: (_err, {projectId, viewId}, result, {client}) => {
		if (result?.previous) {
			client.setQueryData(sectionKeys.buckets(projectId, viewId), result.previous)
		}
	},
	onSettled: (_data, _err, {projectId, viewId}, _result, {client}) =>
		client.invalidateQueries({queryKey: sectionKeys.buckets(projectId, viewId)}),
})

export const deleteSectionMutationOptions = () => mutationOptions({
	// The server moves the section's tasks into the default section.
	mutationFn: async ({projectId, viewId, bucketId}: SectionTarget & {bucketId: number}) => {
		await bucketsDelete({path: {project: projectId, view: viewId, bucket: bucketId}})
	},
	onSettled: (_data, _err, {projectId, viewId}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: sectionKeys.buckets(projectId, viewId)}),
		client.invalidateQueries({queryKey: taskKeys.lists()}),
	]),
})

type Lists = [readonly unknown[], Task[] | undefined][]

export interface MoveTaskInput extends SectionTarget {
	taskId: number
	bucketId: number
	// Completing or reopening follows from the done bucket; the optimistic update mirrors it.
	toDone: boolean
	fromDone: boolean
}

export const moveTaskMutationOptions = () => mutationOptions({
	mutationFn: async ({projectId, viewId, taskId, bucketId}: MoveTaskInput) => {
		await taskBucketUpdate({path: {project: projectId, view: viewId, bucket: bucketId}, body: {task_id: taskId}})
	},
	onMutate: async ({viewId, taskId, bucketId, toDone, fromDone}, {client}) => {
		await client.cancelQueries({queryKey: taskKeys.lists()})
		const snapshot: Lists = client.getQueriesData<Task[]>({queryKey: taskKeys.lists()})
		const move = (task: Task): Task => ({
			...task,
			...(toDone ? {done: true} : fromDone ? {done: false} : {}),
			buckets: [...(task.buckets ?? []).filter(b => b.project_view_id !== viewId), {id: bucketId, project_view_id: viewId}],
		})
		client.setQueriesData<Task[]>({queryKey: taskKeys.lists()}, current => current?.map(t => t.id === taskId ? move(t) : t))
		return {snapshot}
	},
	onError: (_err, _input, result, {client}) => result?.snapshot.forEach(([key, data]) => client.setQueryData(key, data)),
	onSettled: (_data, _err, {taskId}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists()}),
		client.invalidateQueries({queryKey: taskKeys.detail(taskId), refetchType: 'none'}),
	]),
})

export const useCreateSection = () => useMutation(createSectionMutationOptions())
export const useRenameSection = () => useMutation(renameSectionMutationOptions())
export const useMoveSection = () => useMutation(moveSectionMutationOptions())
export const useDeleteSection = () => useMutation(deleteSectionMutationOptions())
export const useMoveTask = () => useMutation(moveTaskMutationOptions())
