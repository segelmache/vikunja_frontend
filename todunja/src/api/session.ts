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

// A visitor who opened a share link gets a token for that one project. It lives in sessionStorage
// (this tab only) and never replaces the account session above.
const SHARE_KEY = 'todunja.linkShare'

export interface LinkShareSession {
	token: string
	projectId: number
	permission: number
}

export function getLinkShare(): LinkShareSession | null {
	try {
		const raw = sessionStorage.getItem(SHARE_KEY)
		return raw ? JSON.parse(raw) as LinkShareSession : null
	} catch {
		return null
	}
}

export function setLinkShare(value: LinkShareSession | null): void {
	try {
		if (value) {
			sessionStorage.setItem(SHARE_KEY, JSON.stringify(value))
		} else {
			sessionStorage.removeItem(SHARE_KEY)
		}
	} catch {
		// Private mode: the visitor has to open the link again after a reload.
	}
}

// The shared view is its own area; everything below /shared talks to the API with the share token.
export const SHARED_PATH = '/shared'
export const isShareView = (): boolean => window.location.pathname === SHARED_PATH

export function isLoggedIn(): boolean {
	return token.value !== null
}
