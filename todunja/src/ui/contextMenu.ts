import {shallowRef} from 'vue'
import type {IconName} from './Icon.vue'

export interface MenuAction {
	label: string
	icon?: IconName
	color?: string
	danger?: boolean
	// Indents entries of a nested list, such as projects.
	depth?: number
	run: () => void
}

// Opens another list in place of the current one.
export interface MenuFolder {
	label: string
	icon?: IconName
	children: MenuEntry[]
}

// A row of icon buttons below a heading (dates, priorities).
export interface MenuChoices {
	heading: string
	choices: (MenuAction & {icon: IconName, iconText?: string, active?: boolean})[]
}

export type MenuEntry = MenuAction | MenuFolder | MenuChoices | 'separator'

export interface OpenMenu {
	entries: MenuEntry[]
	// Where it opens: at the pointer, or below the button that opened it.
	x: number
	y: number
	anchor: HTMLElement | null
	// Gets the focus back when the menu closes.
	returnFocus: HTMLElement | null
}

export const activeMenu = shallowRef<OpenMenu | null>(null)

// Joins groups of entries with separators; empty groups and `false` entries disappear.
export function menuGroups(...groups: (MenuEntry | false)[][]): MenuEntry[] {
	return groups
		.map(group => group.filter(entry => entry !== false))
		.filter(group => group.length > 0)
		.flatMap((group, i) => i ? ['separator' as const, ...group] : group)
}

// Handles both a right click (opens at the pointer) and a click on a menu button (opens below it).
export function openMenu(event: MouseEvent, entries: MenuEntry[]): void {
	if (!entries.length) {
		return
	}
	event.preventDefault()
	event.stopPropagation()
	const target = event.currentTarget as HTMLElement | null
	const anchor = event.type === 'contextmenu' ? null : target
	const rect = anchor?.getBoundingClientRect()
	activeMenu.value = {
		entries,
		x: rect ? rect.left : event.clientX,
		y: rect ? rect.bottom + 4 : event.clientY,
		anchor,
		returnFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
	}
}

export function closeMenu(): void {
	const focus = activeMenu.value?.returnFocus
	activeMenu.value = null
	focus?.focus({preventScroll: true})
}

// Keeps a menu of the given size inside the window.
export function placeMenu(x: number, y: number, width: number, height: number, viewWidth: number, viewHeight: number, margin = 8): {left: number, top: number} {
	const clamp = (value: number, size: number, view: number) => Math.max(margin, Math.min(value, view - size - margin))
	return {left: clamp(x, width, viewWidth), top: clamp(y, height, viewHeight)}
}
