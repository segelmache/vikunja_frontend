import {describe, expect, it} from 'vitest'
import {htmlToPlain, isSimpleHtml, plainToHtml} from './richtext'

describe('richtext', () => {
	it('round-trips paragraphs and line breaks', () => {
		const text = 'Erste Zeile\nZweite Zeile\n\nNeuer Absatz'
		expect(htmlToPlain(plainToHtml(text))).toBe(text)
	})

	it('escapes markup typed by the user', () => {
		expect(plainToHtml('a <b> & c')).toBe('<p>a &lt;b&gt; &amp; c</p>')
		expect(htmlToPlain('<p>a &lt;b&gt; &amp; c</p>')).toBe('a <b> & c')
	})

	it('only treats paragraph/br html as simple', () => {
		expect(isSimpleHtml('')).toBe(true)
		expect(isSimpleHtml('<p>a<br>b</p><p>c</p>')).toBe(true)
		expect(isSimpleHtml('<p>a <strong>b</strong></p>')).toBe(false)
		expect(isSimpleHtml('<ul><li>x</li></ul>')).toBe(false)
	})

	it('returns empty html for empty text', () => {
		expect(plainToHtml('  \n ')).toBe('')
	})
})
