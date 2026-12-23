import {describe, expect, it} from 'vitest'
import {decodeKey, isSameKey, pushSupport} from './push'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile'

describe('pushSupport', () => {
	const env = {hasPush: true, userAgent: ANDROID, maxTouchPoints: 5, standalone: false}

	it('works in browsers with push, installed or not', () => {
		expect(pushSupport(env)).toBe('ok')
		expect(pushSupport({...env, userAgent: MAC, maxTouchPoints: 0})).toBe('ok')
		expect(pushSupport({...env, hasPush: false})).toBe('unsupported')
	})

	it('needs the home screen app on iPhone and iPad', () => {
		expect(pushSupport({...env, hasPush: false, userAgent: IPHONE})).toBe('install')
		expect(pushSupport({...env, hasPush: false, userAgent: MAC})).toBe('install')
		expect(pushSupport({...env, userAgent: IPHONE, standalone: true})).toBe('ok')
		expect(pushSupport({...env, hasPush: false, userAgent: IPHONE, standalone: true})).toBe('unsupported')
	})
})

describe('keys', () => {
	it('decodes base64url and compares', () => {
		const key = decodeKey('-_8B')
		expect([...key]).toEqual([251, 255, 1])
		expect(isSameKey(new Uint8Array([251, 255, 1]).buffer, key)).toBe(true)
		expect(isSameKey(new Uint8Array([251, 255, 2]).buffer, key)).toBe(false)
		expect(isSameKey(null, key)).toBe(false)
	})
})
