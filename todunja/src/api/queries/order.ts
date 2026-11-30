import type {InjectionKey, Ref} from 'vue'
import {mutationOptions, useMutation, useQueryClient} from '@tanstack/vue-query'
import {tasksPositionUpdate} from '../generated'
import type {Task} from '../generated'
import {neighboursAfterDrop, positionBetween} from '@/domain/ordering'
import {projectViewsQuery} from './projectViews'
import {taskKeys} from './tasks'

export interface ReorderInput {
	taskId: number
	position: number
	viewId: number
}

export const reorderTaskMutationOptions = () => mutationOptions({
	mutationFn: async ({taskId, position, viewId}: ReorderInput) =>
		(await tasksPositionUpdate({path: {task: taskId}, body: {position, project_view_id: viewId}})).data,
	onMutate: async ({taskId, position}, {client}) => {
		await client.cancelQueries({queryKey: taskKeys.lists()})
		const snapshot = client.getQueriesData<Task[]>({queryKey: taskKeys.lists()})
		client.setQueriesData<Task[]>({queryKey: taskKeys.lists()}, current =>
			current?.map(t => t.id === taskId ? {...t, position} : t))
		return {snapshot}
	},
	onError: (_err, _input, result, {client}) => result?.snapshot.forEach(([key, data]) => client.setQueryData(key, data)),
	// The server may have renumbered the whole view if the gap got too small.
	onSettled: (_data, _err, _input, _result, {client}) => client.invalidateQueries({queryKey: taskKeys.lists()}),
})

export type ReorderTask = (taskId: number, orderedIds: number[]) => void

// Provided by a project view whose sort is "manual"; lists use it to enable reordering by drag.
export const reorderKey: InjectionKey<Ref<ReorderTask | undefined>> = Symbol('reorder-task')

// `orderedIds` is the list's order after the drop; the moved task is placed between its new neighbours.
export function useReorderTask(projectId: () => number, tasks: () => Task[] | undefined): ReorderTask {
	const client = useQueryClient()
	const mutation = useMutation(reorderTaskMutationOptions())
	return (taskId, orderedIds) => {
		const views = client.getQueryData(projectViewsQuery(projectId()).queryKey)
		const viewId = views?.find(v => v.view_kind === 'list')?.id
		if (!viewId) {
			return
		}
		const {prevId, nextId} = neighboursAfterDrop(orderedIds, taskId)
		const positionOf = (id: number | undefined) => id === undefined ? undefined : tasks()?.find(t => t.id === id)?.position
		mutation.mutate({taskId, viewId, position: positionBetween(positionOf(prevId), positionOf(nextId))})
	}
}
