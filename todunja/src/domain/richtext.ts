// Task descriptions are HTML on the wire. Phase 1 edits them as plain text, but only when
// that is lossless: anything with more than paragraphs and line breaks stays read-only.
const SIMPLE = /^(?:<p>[^<]*(?:<br\s*\/?>[^<]*)*<\/p>)*$/

export function isSimpleHtml(html: string | undefined): boolean {
	return !html || SIMPLE.test(html.trim())
}

const ENTITIES: Record<string, string> = {'&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '\'', '&nbsp;': ' '}
const unescape = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, m => ENTITIES[m]!)
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function htmlToPlain(html: string | undefined): string {
	if (!html) {
		return ''
	}
	return unescape(html
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<\/p>\s*<p>/gi, '\n\n')
		.replace(/<\/?p>/gi, ''))
		.trim()
}

export function plainToHtml(text: string): string {
	const trimmed = text.trim()
	if (!trimmed) {
		return ''
	}
	return trimmed
		.split(/\n{2,}/)
		.map(paragraph => `<p>${escape(paragraph).replace(/\n/g, '<br>')}</p>`)
		.join('')
}

// One-line preview of an HTML description for list rows.
export function snippet(html: string | undefined, max = 140): string {
	const text = unescape((html ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
	return text.length > max ? `${text.slice(0, max - 1)}…` : text
}
