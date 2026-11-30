// Lower-cased, trimmed text; searching starts at two characters.
export const normalizeQuery = (text: string): string => text.trim().toLowerCase()

export const matches = (title: string | undefined, query: string): boolean =>
	query.length >= 2 && (title ?? '').toLowerCase().includes(query)
