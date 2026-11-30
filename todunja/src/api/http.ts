import {client} from './generated/client.gen'
import {authRefreshToken} from './generated'
import {getLinkShare, getToken, isShareView, setToken} from './session'

// Same-origin by default (reverse proxy or the Vite dev proxy). Override for a separate origin.
export const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v2'

const retryable = new WeakMap<Request, Request>()
let refreshing: Promise<boolean> | null = null

// One refresh at a time; the refresh token lives in an HttpOnly cookie.
function refreshSession(): Promise<boolean> {
	refreshing ??= authRefreshToken({client, throwOnError: false, credentials: 'include'})
		.then(res => {
			const token = res.data?.token
			if (token) {
				setToken(token)
				return true
			}
			return false
		})
		.catch(() => false)
		.finally(() => {
			refreshing = null
		})
	return refreshing
}

export function configureApiClient(onSessionExpired: () => void): void {
	client.setConfig({baseUrl: API_BASE_URL, credentials: 'include', throwOnError: true})
	client.interceptors.request.clear()
	client.interceptors.response.clear()

	client.interceptors.request.use(request => {
		const token = isShareView() ? getLinkShare()?.token : getToken()
		if (token && !request.headers.has('Authorization')) {
			request.headers.set('Authorization', `Bearer ${token}`)
		}
		retryable.set(request, request.clone())
		return request
	})

	client.interceptors.response.use(async (response, request) => {
		const isAuthCall = new URL(request.url, location.href).pathname.endsWith('/user/token/refresh')
		if (response.status !== 401 || isAuthCall || isShareView() || !getToken()) {
			return response
		}
		const original = retryable.get(request)
		if (original && await refreshSession()) {
			const retry = new Request(original)
			retry.headers.set('Authorization', `Bearer ${getToken()}`)
			return fetch(retry)
		}
		setToken(null)
		onSessionExpired()
		return response
	})
}
