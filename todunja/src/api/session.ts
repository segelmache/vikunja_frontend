import {ref, readonly} from 'vue'

const STORAGE_KEY = 'todunja.token'

function load(): string | null {
	try {
		return localStorage.getItem(STORAGE_KEY)
	} catch {
		return null
	}
}

const token = ref<string | null>(load())

export const sessionToken = readonly(token)

export function getToken(): string | null {
	return token.value
}

export function setToken(value: string | null): void {
	token.value = value
	try {
		if (value) {
			localStorage.setItem(STORAGE_KEY, value)
		} else {
			localStorage.removeItem(STORAGE_KEY)
		}
	} catch {
		// Private mode etc.: the session just lives in memory.
	}
}

export function isLoggedIn(): boolean {
	return token.value !== null
}
