import {ref} from 'vue'
import type {RouteLocationNormalized} from 'vue-router'

export interface RecentView {
	name: string
	id?: number
}

const KEY = 'todunja.recentViews'
const KEPT = 6
const TRACKED = new Set(['inbox', 'today', 'upcoming', 'filters-labels', 'projects', 'project', 'label', 'filter'])

function load(): RecentView[] {
	try {
		const list = JSON.parse(localStorage.getItem(KEY) ?? '[]')
		return Array.isArray(list) ? list.filter(v => TRACKED.has(v?.name)) : []
	} catch {
		return []
	}
}

// Newest first; the first entry is the page that is open. Only names and ids are kept.
export const recentViews = ref<RecentView[]>(load())

export function rememberView(route: Pick<RouteLocationNormalized, 'name' | 'params'>): void {
	const name = String(route.name)
	if (!TRACKED.has(name)) {
		return
	}
	const id = Number(route.params.id) || undefined
	recentViews.value = [{name, id}, ...recentViews.value.filter(v => v.name !== name || v.id !== id)].slice(0, KEPT)
	try {
		localStorage.setItem(KEY, JSON.stringify(recentViews.value))
	} catch {
		// Only remembered for this visit in private mode.
	}
}
