import {beforeEach, describe, expect, it} from 'vitest'
import {authorizeUrl, consumeLinkingState, redirectUrlFor} from './openid'

const provider = {key: 'kc', auth_url: 'https://idp.example/auth', client_id: 'todunja', scope: 'openid profile email'}

describe('authorizeUrl', () => {
	it('points the provider back at this app', () => {
		const url = new URL(authorizeUrl(provider, 'abc', 'https://todo.example'))
		expect(url.origin + url.pathname).toBe('https://idp.example/auth')
		expect(url.searchParams.get('redirect_uri')).toBe('https://todo.example/auth/openid/kc')
		expect(url.searchParams.get('client_id')).toBe('todunja')
		expect(url.searchParams.get('scope')).toBe('openid profile email')
		expect(url.searchParams.get('state')).toBe('abc')
		expect(url.searchParams.get('response_type')).toBe('code')
	})

	it('extends an auth url that already has a query', () => {
		const url = new URL(authorizeUrl({...provider, auth_url: 'https://idp.example/auth?realm=x'}, 's', 'https://t'))
		expect(url.searchParams.get('realm')).toBe('x')
		expect(url.searchParams.get('state')).toBe('s')
	})

	it('builds the redirect url from the provider key', () => {
		expect(redirectUrlFor('okta', 'https://t')).toBe('https://t/auth/openid/okta')
	})
})

describe('consumeLinkingState', () => {
	beforeEach(() => sessionStorage.clear())

	it('accepts the started state exactly once', () => {
		sessionStorage.setItem('todunja.openidState', 'abc')
		sessionStorage.setItem('todunja.openidLinking', '1')
		expect(consumeLinkingState('abc')).toBe(true)
		expect(consumeLinkingState('abc')).toBe(false)
	})

	it('rejects a foreign or missing state', () => {
		sessionStorage.setItem('todunja.openidState', 'abc')
		sessionStorage.setItem('todunja.openidLinking', '1')
		expect(consumeLinkingState('other')).toBe(false)
		expect(consumeLinkingState(undefined)).toBe(false)
	})
})
