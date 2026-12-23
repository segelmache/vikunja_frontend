import {describe, expect, it} from 'vitest'
import {textOn} from './colors'

describe('textOn', () => {
	it('puts white on dark and black on light colours', () => {
		expect(textOn('#148fad')).toBe('#ffffff')
		expect(textOn('#4180ff')).toBe('#ffffff')
		expect(textOn('#ffe066')).toBe('#000000')
		expect(textOn('#fff')).toBe('#000000')
	})
})
