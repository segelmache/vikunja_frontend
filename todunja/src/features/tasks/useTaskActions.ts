import type {Task} from '@/api/generated'
import {useDeleteTask, useRestoreTask, useUpdateTask} from '@/api/queries/tasks'
import {showToast} from '@/ui/toast'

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
					showToast('Aufgabe erledigt', {action: {label: 'Rückgängig', run: () => setDone(task, false)}})
				} else if (done) {
					showToast('Wiederholt sich: nächster Termin gesetzt')
				}
			},
		})
	}

	function remove(task: Task): void {
		del.mutate(task.id!, {
			onSuccess: () => showToast('Aufgabe gelöscht', {
				action: {label: 'Rückgängig', run: () => restore.mutate(task.id!)},
			}),
		})
	}

	function patch(task: Task, fields: Parameters<typeof update.mutate>[0]['patch']): void {
		update.mutate({id: task.id!, patch: fields})
	}

	return {setDone, remove, patch}
}
