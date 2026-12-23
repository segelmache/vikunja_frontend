import type {Project, Task} from '@/api/generated'
import {useDeleteTask, useRestoreTask, useUpdateTask} from '@/api/queries/tasks'
import {showToast} from '@/ui/toast'
import {t} from '@/i18n'

// User-facing task operations, each with an undo toast where it makes sense.
export function useTaskActions() {
	const update = useUpdateTask()
	const del = useDeleteTask()
	const restore = useRestoreTask()

	function setDone(task: Task, done: boolean): void {
		update.mutate({id: task.id!, patch: {done}, keepInLists: true}, {
			onSuccess: updated => {
				// A repeating task comes back as not done, with its next due date.
				if (done && updated.done) {
					showToast(t('task.done'), {action: {label: t('common.undo'), run: () => setDone(task, false)}})
				} else if (done) {
					showToast(t('task.repeats'))
				}
			},
		})
	}

	function remove(task: Task): void {
		del.mutate(task.id!, {
			onSuccess: () => showToast(t('task.deleted'), {
				action: {label: t('common.undo'), run: () => restore.mutate(task.id!)},
			}),
		})
	}

	function patch(task: Task, fields: Parameters<typeof update.mutate>[0]['patch']): void {
		update.mutate({id: task.id!, patch: fields})
	}

	function move(task: Task, project: Project): void {
		update.mutate({id: task.id!, patch: {project_id: project.id}}, {
			onSuccess: () => showToast(t('task.moved', {title: project.title}), {
				action: {label: t('common.undo'), run: () => patch(task, {project_id: task.project_id})},
			}),
		})
	}

	return {setDone, remove, patch, move}
}
