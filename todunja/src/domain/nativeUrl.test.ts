import {describe, expect, it} from 'vitest'
import {parseNativeUrl} from './nativeUrl'

describe('parseNativeUrl', () => {
	it('accepts web addresses', () => {
		expect(parseNativeUrl({nativeUrl: 'http://192.0.2.1:3456'})).toBe('http://192.0.2.1:3456')
		expect(parseNativeUrl({nativeUrl: 'https://vikunja.example.com/'})).toBe('https://vikunja.example.com/')
	})

	it('ignores missing, empty and unsafe values', () => {
		for (const config of [null, undefined, {}, {nativeUrl: ''}, {nativeUrl: 5}, {nativeUrl: 'http://'}, {nativeUrl: 'javascript:alert(1)'}]) {
			expect(parseNativeUrl(config)).toBeNull()
		}
	})
})
