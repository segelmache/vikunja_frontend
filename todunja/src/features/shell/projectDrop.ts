import Sortable from 'sortablejs'
import type {Directive} from 'vue'

// Called after a project was dropped: where it went (parent 0 = top level) and the sibling order there.
export type ProjectMove = (projectId: number, parentId: number, orderedIds: number[]) => void

interface Zone extends HTMLElement {
	__sortable?: Sortable
	__move?: ProjectMove
}

const DRAGGING = 'dragging-projects'

// Lets project rows (li.pitem[data-project-id]) be dragged within and between lists (ul[data-parent-id]).
// The DOM move is undone; the cache decides what is shown.
export const vProjectDrop: Directive<Zone, ProjectMove> = {
	mounted(el, binding) {
		el.__move = binding.value
		el.__sortable = Sortable.create(el, {
			group: 'projects',
			animation: 150,
			// The Inbox stays where it is (marked data-locked).
			draggable: '.pitem:not([data-locked])',
			delay: 180,
			delayOnTouchOnly: true,
			touchStartThreshold: 6,
			ghostClass: 'drag-ghost',
			chosenClass: 'drag-chosen',
			// A pointer never needs the browser's own link drag.
			fallbackOnBody: true,
			swapThreshold: 0.65,
			onStart: () => document.body.classList.add(DRAGGING),
			onEnd(evt) {
				document.body.classList.remove(DRAGGING)
				const {from, to, item, oldIndex} = evt
				if (oldIndex === undefined) {
					return
				}
				const projectId = Number(item.dataset.projectId)
				const order = Array.from(to.children).filter(li => li.classList.contains('pitem')).map(li => Number((li as HTMLElement).dataset.projectId))
				from.insertBefore(item, from.children[oldIndex] ?? null)
				if (to === from && evt.newIndex === oldIndex) {
					return
				}
				const parentId = Number((to as HTMLElement).dataset.parentId ?? 0)
				if (projectId) {
					;(to as Zone).__move?.(projectId, parentId, order)
				}
			},
		})
	},
	updated(el, binding) {
		el.__move = binding.value
	},
	unmounted(el) {
		el.__sortable?.destroy()
	},
}
