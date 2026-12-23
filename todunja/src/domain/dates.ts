import {currentLocale, tIn} from '@/i18n'

// Vikunja stores "no date" as the Go zero time. Dates at exactly 00:00 local time are
// treated as all-day by convention; Todunja only uses this for display.
export type DueBucket = 'none' | 'overdue' | 'today' | 'tomorrow' | 'later'

export const startOfDay = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate())

export const addDays = (d: Date, days: number): Date => {
	const copy = new Date(d)
	copy.setDate(copy.getDate() + days)
	return copy
}

export const NO_DATE = '0001-01-01T00:00:00Z'

export function parseDue(due: string | null | undefined): Date | null {
	if (!due) {
		return null
	}
	const date = new Date(due)
	return Number.isNaN(date.getTime()) || date.getFullYear() <= 1 ? null : date
}

export const hasTime = (d: Date): boolean => d.getHours() !== 0 || d.getMinutes() !== 0

export function dueBucket(due: string | null | undefined, now: Date = new Date()): DueBucket {
	const date = parseDue(due)
	if (!date) {
		return 'none'
	}
	const today = startOfDay(now)
	if (date < today) {
		return 'overdue'
	}
	if (date < addDays(today, 1)) {
		return 'today'
	}
	if (date < addDays(today, 2)) {
		return 'tomorrow'
	}
	return 'later'
}

export interface DueLabel {
	text: string
	bucket: DueBucket
}

export function formatDue(due: string | null | undefined, now: Date = new Date(), locale: string = currentLocale()): DueLabel | null {
	const date = parseDue(due)
	if (!date) {
		return null
	}
	const bucket = dueBucket(due, now)
	const time = hasTime(date) ? date.toLocaleTimeString(locale, {hour: '2-digit', minute: '2-digit'}) : ''
	const today = startOfDay(now)
	let day: string
	if (bucket === 'today') {
		day = tIn(locale, 'common.today')
	} else if (bucket === 'tomorrow') {
		day = tIn(locale, 'common.tomorrow')
	} else if (date >= today && date < addDays(today, 7)) {
		day = date.toLocaleDateString(locale, {weekday: 'long'})
	} else {
		const sameYear = date.getFullYear() === now.getFullYear()
		day = date.toLocaleDateString(locale, {day: 'numeric', month: 'short', ...(sameYear ? {} : {year: 'numeric'})})
	}
	return {text: time ? `${day} ${time}` : day, bucket}
}

export type QuickDate = 'today' | 'tomorrow' | 'weekend' | 'nextWeek'

export function quickDate(kind: QuickDate, now: Date = new Date()): Date {
	const today = startOfDay(now)
	const dow = today.getDay()
	switch (kind) {
		case 'today':
			return today
		case 'tomorrow':
			return addDays(today, 1)
		case 'weekend':
			return addDays(today, (6 - dow + 7) % 7 || 7)
		case 'nextWeek':
			return addDays(today, (8 - dow) % 7 || 7)
	}
}

// Another day, same time of day.
export function rescheduleTo(due: Date | null, day: Date): Date {
	const next = startOfDay(day)
	if (due) {
		next.setHours(due.getHours(), due.getMinutes(), due.getSeconds())
	}
	return next
}

// Completed tasks are only fetched for a recent window, never the whole history.
export const COMPLETED_WINDOW_DAYS = 14

// Open tasks plus the ones finished since `since`.
export const openOrRecentlyDone = (since: Date): string => `(done = false || done_at > ${since.toISOString()})`

export const completedSince = (now: Date = new Date()): Date => addDays(startOfDay(now), -COMPLETED_WINDOW_DAYS)

// Server-side filter for the Today list: everything open that is due before tomorrow 00:00 local,
// and, when asked, what was completed today.
// The server rounds "now/d" unreliably and treats "<" as inclusive at the exact boundary,
// so use an absolute bound one second earlier.
export function todayFilter(now: Date = new Date(), includeCompleted = false): string {
	const bound = new Date(addDays(startOfDay(now), 1).getTime() - 1000).toISOString()
	if (!includeCompleted) {
		return `done = false && due_date < ${bound}`
	}
	const startOfToday = new Date(startOfDay(now).getTime() - 1000)
	return `due_date < ${bound} && ${openOrRecentlyDone(startOfToday)}`
}
