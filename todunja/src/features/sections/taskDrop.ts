import Sortable from 'sortablejs'
import type {Directive} from 'vue'

type DropHandler = (taskId: number, sectionId: number) => void

interface DropZone extends HTMLElement {
	__sortable?: Sortable
	__onDrop?: DropHandler
}

// Lets tasks (li.task[data-task-id]) be dragged between lists (ul[data-section-id]).
// Sortable only reports the drop; the move itself goes through the query cache, so the
// DOM change Sortable made is undone and Vue renders the new state.
export const vTaskDrop: Directive<DropZone, DropHandler> = {
	mounted(el, binding) {
		el.__onDrop = binding.value
		el.__sortable = Sortable.create(el, {
			group: 'tasks',
			sort: false,
			animation: 150,
			draggable: '.task',
			// A short press on touch screens, so scrolling still works.
			delay: 180,
			delayOnTouchOnly: true,
			touchStartThreshold: 6,
			ghostClass: 'drag-ghost',
			chosenClass: 'drag-chosen',
			filter: '.check, button, input, a',
			preventOnFilter: false,
			onEnd(evt) {
				const {from, to, item, oldIndex} = evt
				if (to === from || oldIndex === undefined) {
					return
				}
				from.insertBefore(item, from.children[oldIndex] ?? null)
				const taskId = Number(item.dataset.taskId)
				const sectionId = Number((to as HTMLElement).dataset.sectionId)
				if (taskId && sectionId) {
					;(to as DropZone).__onDrop?.(taskId, sectionId)
				}
			},
		})
	},
	updated(el, binding) {
		el.__onDrop = binding.value
	},
	unmounted(el) {
		el.__sortable?.destroy()
	},
}
