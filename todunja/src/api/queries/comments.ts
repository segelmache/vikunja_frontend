import {mutationOptions, queryOptions, useMutation, useQuery} from '@tanstack/vue-query'
import {taskCommentsCreate, taskCommentsDelete, taskCommentsList} from '../generated'
import {fetchAllPages} from '../pagination'
import {taskKeys} from './tasks'

export const commentKeys = {
	task: (taskId: number) => ['comments', taskId] as const,
}

export const commentsQuery = (taskId: number) => queryOptions({
	queryKey: commentKeys.task(taskId),
	queryFn: () => fetchAllPages(async page => (await taskCommentsList({path: {task: taskId}, query: {page, order_by: 'asc', format: 'html'}})).data),
})

export const useComments = (taskId: () => number) => useQuery(() => commentsQuery(taskId()))

// The comment count shown on list rows changes with these.
const refresh = (client: import('@tanstack/vue-query').QueryClient, taskId: number) => Promise.all([
	client.invalidateQueries({queryKey: commentKeys.task(taskId)}),
	client.invalidateQueries({queryKey: taskKeys.lists(), refetchType: 'none'}),
])

export const addCommentMutationOptions = () => mutationOptions({
	mutationFn: async ({taskId, html}: {taskId: number, html: string}) =>
		(await taskCommentsCreate({path: {task: taskId}, query: {format: 'html'}, body: {comment: html}})).data,
	onSettled: (_d, _e, {taskId}, _r, {client}) => refresh(client, taskId),
})

export const deleteCommentMutationOptions = () => mutationOptions({
	mutationFn: async ({taskId, commentId}: {taskId: number, commentId: number}) => {
		await taskCommentsDelete({path: {task: taskId, commentid: commentId}})
	},
	onSettled: (_d, _e, {taskId}, _r, {client}) => refresh(client, taskId),
})

export const useAddComment = () => useMutation(addCommentMutationOptions())
export const useDeleteComment = () => useMutation(deleteCommentMutationOptions())
