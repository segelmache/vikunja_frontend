// Linking an external account sends the user to the provider and back to this app, which
// has to be registered at the provider as redirect URI (<origin>/auth/openid/<provider key>).

const STATE_KEY = 'todunja.openidState'
const LINKING_KEY = 'todunja.openidLinking'

export interface LinkableProvider {
	key?: string
	name?: string
	auth_url?: string
	client_id?: string
	scope?: string
}

export const redirectUrlFor = (providerKey: string, origin = location.origin): string => `${origin}/auth/openid/${providerKey}`

const randomState = (): string => {
	const bytes = new Uint8Array(18)
	crypto.getRandomValues(bytes)
	return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

export function authorizeUrl(provider: LinkableProvider, state: string, origin = location.origin): string {
	const params = new URLSearchParams({
		client_id: provider.client_id ?? '',
		redirect_uri: redirectUrlFor(provider.key ?? '', origin),
		response_type: 'code',
		scope: provider.scope ?? 'openid',
		state,
		// Lets the user pick another account than the one the provider is signed in with.
		prompt: 'select_account',
	})
	return `${provider.auth_url}${provider.auth_url?.includes('?') ? '&' : '?'}${params}`
}

export function startLinking(provider: LinkableProvider): void {
	const state = randomState()
	sessionStorage.setItem(STATE_KEY, state)
	sessionStorage.setItem(LINKING_KEY, '1')
	location.href = authorizeUrl(provider, state)
}

// The state must be the one this browser started, and only once.
export function consumeLinkingState(state: unknown): boolean {
	const ok = typeof state === 'string' && state !== '' && sessionStorage.getItem(STATE_KEY) === state && sessionStorage.getItem(LINKING_KEY) === '1'
	sessionStorage.removeItem(STATE_KEY)
	sessionStorage.removeItem(LINKING_KEY)
	return ok
}
