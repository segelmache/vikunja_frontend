import Sortable from 'sortablejs'
import type {Directive} from 'vue'

export interface DropHandlers {
	// A task was dropped into another list.
	drop: (taskId: number, sectionId: number) => void
	// A task was moved within its own list; `orderedIds` is the list's top-level order after the move.
	reorder?: (taskId: number, orderedIds: number[]) => void
}

interface DropZone extends HTMLElement {
	__sortable?: Sortable
	__handlers?: DropHandlers
}

// Lets tasks (li.task[data-task-id]) be dragged between lists (ul[data-section-id]).
// Sortable only reports the drop; the move itself goes through the query cache, so the
// DOM change Sortable made is undone and Vue renders the new state.
export const vTaskDrop: Directive<DropZone, DropHandlers> = {
	mounted(el, binding) {
		el.__handlers = binding.value
		el.__sortable = Sortable.create(el, {
			group: 'tasks',
			sort: !!binding.value.reorder,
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
				if (oldIndex === undefined) {
					return
				}
				const taskId = Number(item.dataset.taskId)
				// Either way the DOM move is undone; the cache decides what is shown.
				const order = Array.from(from.children).filter(li => !li.classList.contains('sub')).map(li => Number((li as HTMLElement).dataset.taskId))
				from.insertBefore(item, from.children[oldIndex] ?? null)
				if (to === from) {
					if (evt.newIndex !== oldIndex && !item.classList.contains('sub')) {
						;(to as DropZone).__handlers?.reorder?.(taskId, order)
					}
					return
				}
				const sectionId = Number((to as HTMLElement).dataset.sectionId)
				if (taskId && sectionId) {
					;(to as DropZone).__handlers?.drop(taskId, sectionId)
				}
			},
		})
	},
	updated(el, binding) {
		el.__handlers = binding.value
		el.__sortable?.option('sort', !!binding.value.reorder)
	},
	unmounted(el) {
		el.__sortable?.destroy()
	},
}
