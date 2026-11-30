export interface ActiveToken {
	prefix: '@' | '#'
	query: string
}

// The "@..." or "#..." word the user is currently typing at the end of the input.
export function activeToken(text: string): ActiveToken | null {
	const match = /(?:^|\s)([@#])([^\s"']*)$/.exec(text)
	return match ? {prefix: match[1] as '@' | '#', query: match[2]!} : null
}

const quoteIfNeeded = (name: string) => /\s/.test(name) ? `"${name}"` : name

// Replaces the token being typed with the chosen name and leaves a trailing space.
export function applySuggestion(text: string, token: ActiveToken, name: string): string {
	return text.replace(/(^|\s)[@#][^\s"']*$/, `$1${token.prefix}${quoteIfNeeded(name)} `)
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Removes an already typed "@name" / "#name" (quoted or not) from the text.
export function removeToken(text: string, prefix: '@' | '#', name: string): string {
	const escaped = escapeRegExp(name)
	return text
		.replace(new RegExp(`(^|\\s)${escapeRegExp(prefix)}(?:"${escaped}"|'${escaped}'|${escaped})(?=\\s|$)`, 'i'), '$1')
		.replace(/\s{2,}/g, ' ')
		.trimStart()
}

export function filterSuggestions<T extends {title?: string}>(items: T[], query: string, exclude: string[] = [], limit = 5): T[] {
	const q = query.toLowerCase()
	const skip = new Set(exclude.map(e => e.toLowerCase()))
	// An exact match is already what the user typed, so it is no suggestion.
	return items
		.filter(i => i.title && !skip.has(i.title.toLowerCase()) && i.title.toLowerCase().includes(q) && i.title.toLowerCase() !== q)
		.sort((a, b) => Number(b.title!.toLowerCase().startsWith(q)) - Number(a.title!.toLowerCase().startsWith(q)))
		.slice(0, limit)
}
