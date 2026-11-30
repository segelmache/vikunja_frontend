import {describe, expect, it} from 'vitest'
import {labelColor} from './labels'

describe('labelColor', () => {
	it('adds the hash and rejects empty or invalid values', () => {
		expect(labelColor({hex_color: 'e8453c'})).toBe('#e8453c')
		expect(labelColor({hex_color: '#fff'})).toBe('#fff')
		expect(labelColor({hex_color: ''})).toBeNull()
		expect(labelColor({hex_color: 'zzz'})).toBeNull()
		expect(labelColor({})).toBeNull()
	})
})
