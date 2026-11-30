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
