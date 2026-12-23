import {computed, ref, shallowRef} from 'vue'
import type {Label, Project, Task} from '@/api/generated'
import type {AppFilter} from '@/api/queries/filters'
import {openMenu, type MenuEntry} from '@/ui/contextMenu'

// What has a context menu. The entries are built by ItemMenus.vue, which lives in the app shell:
// one place holds the mutations and dialogs, and rows only say what was clicked.
export interface MenuItems {
	project: Project
	task: Task
	filter: AppFilter
	label: Label
}

export type MenuBuilders = {[K in keyof MenuItems]: (item: MenuItems[K]) => MenuEntry[]}

const builders = shallowRef<MenuBuilders | null>(null)

export const hasItemMenus = computed(() => builders.value !== null)

export function provideItemMenus(value: MenuBuilders | null): void {
	builders.value = value
}

// The pointer that opened the menu: a long press on a touch screen starts a drag instead.
const isTouch = (event: MouseEvent) => event.type === 'contextmenu' && (event as PointerEvent).pointerType === 'touch'

// Without a shell (the public view of a share link) the browser's own menu opens.
export function openItemMenu<K extends keyof MenuItems>(event: MouseEvent, kind: K, item: MenuItems[K]): void {
	if (isTouch(event)) {
		event.preventDefault()
		return
	}
	if (builders.value) {
		openMenu(event, builders.value[kind](item))
	}
}

// --- dialogs opened from menus and page headers ------------------------------------------------------

export type ItemDialog =
	| {kind: 'project', project?: Project, parentId?: number, position?: number}
	| {kind: 'share', project: Project}
	| {kind: 'filter', filter: AppFilter}
	| {kind: 'label', label: Label}
	| {kind: 'date', task: Task}
	| {kind: 'confirm', title: string, message: string, run: () => void}

export const itemDialog = ref<ItemDialog | null>(null)
