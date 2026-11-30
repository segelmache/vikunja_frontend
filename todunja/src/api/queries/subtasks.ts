import {mutationOptions, useMutation} from '@tanstack/vue-query'
import {tasksCreate, tasksRelationsCreate, tasksRelationsDelete} from '../generated'
import type {Task} from '../generated'
import {taskKeys} from './tasks'

export interface AddSubtaskInput {
	parent: Task
	title: string
}

// Creates the task next to its parent, then links the two.
export const addSubtaskMutationOptions = () => mutationOptions({
	scope: {id: 'create-task'},
	mutationFn: async ({parent, title}: AddSubtaskInput) => {
		const child = (await tasksCreate({path: {project: parent.project_id!}, body: {title, project_id: parent.project_id}})).data
		await tasksRelationsCreate({
			path: {task: parent.id!},
			body: {other_task_id: child.id, relation_kind: 'subtask'},
		})
		return child
	},
	onSettled: (_data, _err, {parent}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists()}),
		client.invalidateQueries({queryKey: taskKeys.detail(parent.id!)}),
	]),
})

// Only the link goes away; the task itself stays.
export const unlinkSubtaskMutationOptions = () => mutationOptions({
	mutationFn: async ({parentId, childId}: {parentId: number, childId: number}) => {
		await tasksRelationsDelete({path: {task: parentId, relationKind: 'subtask', otherTask: childId}})
	},
	onSettled: (_data, _err, {parentId, childId}, _result, {client}) => Promise.all([
		client.invalidateQueries({queryKey: taskKeys.lists()}),
		client.invalidateQueries({queryKey: taskKeys.detail(parentId)}),
		client.invalidateQueries({queryKey: taskKeys.detail(childId)}),
	]),
})

export const useAddSubtask = () => useMutation(addSubtaskMutationOptions())
export const useUnlinkSubtask = () => useMutation(unlinkSubtaskMutationOptions())
