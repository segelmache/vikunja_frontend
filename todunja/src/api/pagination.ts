interface Page<T> {
	items?: T[] | null
	total_pages?: number
}

// Sweeps every page; drive paging from the response, not from the size we asked for.
export async function fetchAllPages<T>(fetchPage: (page: number) => Promise<Page<T>>): Promise<T[]> {
	const items: T[] = []
	for (let page = 1, totalPages = 1; page <= totalPages; page++) {
		const data = await fetchPage(page)
		items.push(...(data.items ?? []))
		totalPages = data.total_pages ?? 1
	}
	return items
}
