import {ref, watch} from 'vue'

const KEY = 'todunja.sidebarCollapsed'

function load(): boolean {
	try {
		return localStorage.getItem(KEY) === '1'
	} catch {
		return false
	}
}

export const sidebarCollapsed = ref(load())

watch(sidebarCollapsed, value => {
	try {
		localStorage.setItem(KEY, value ? '1' : '0')
	} catch {
		// Not persisted in private mode; the toggle still works for this visit.
	}
})

const PROJECTS_KEY = 'todunja.collapsedProjects'

function loadProjects(): number[] {
	try {
		const ids = JSON.parse(localStorage.getItem(PROJECTS_KEY) ?? '[]')
		return Array.isArray(ids) ? ids.map(Number) : []
	} catch {
		return []
	}
}

// Projects whose children are folded away in the sidebar (per device).
export const collapsedProjects = ref<number[]>(loadProjects())

export function toggleProject(id: number): void {
	const ids = collapsedProjects.value
	collapsedProjects.value = ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]
	try {
		localStorage.setItem(PROJECTS_KEY, JSON.stringify(collapsedProjects.value))
	} catch {
		// Not persisted in private mode.
	}
}
