import {addDays, startOfDay} from './dates'
import {currentLocale} from '@/i18n'

export interface MonthBlock {
	key: string
	label: string
	// Monday-first weeks; null pads days outside the month.
	weeks: (Date | null)[][]
}

export function buildMonth(year: number, month: number, locale: string = currentLocale()): MonthBlock {
	const first = new Date(year, month, 1)
	const days = new Date(year, month + 1, 0).getDate()
	const lead = (first.getDay() + 6) % 7
	const cells: (Date | null)[] = [
		...Array.from({length: lead}, () => null),
		...Array.from({length: days}, (_, i) => new Date(year, month, i + 1)),
	]
	while (cells.length % 7 !== 0) {
		cells.push(null)
	}
	return {
		key: `${year}-${month + 1}`,
		label: first.toLocaleDateString(locale, {month: 'long', year: 'numeric'}),
		weeks: Array.from({length: cells.length / 7}, (_, w) => cells.slice(w * 7, w * 7 + 7)),
	}
}

export function monthsFrom(start: Date, count: number, locale: string = currentLocale()): MonthBlock[] {
	return Array.from({length: count}, (_, i) => {
		const d = new Date(start.getFullYear(), start.getMonth() + i, 1)
		return buildMonth(d.getFullYear(), d.getMonth(), locale)
	})
}

// "Mo." within the coming week, otherwise "9. Dez."
export function dateHint(date: Date, now: Date = new Date(), locale: string = currentLocale()): string {
	const diff = Math.round((startOfDay(date).getTime() - startOfDay(addDays(now, 0)).getTime()) / 86_400_000)
	if (diff >= 0 && diff < 7) {
		// German abbreviates with a dot ("Mo."), but some ICU versions omit it; English has none.
		const short = date.toLocaleDateString(locale, {weekday: 'short'})
		return locale.startsWith('de') ? short.replace(/\.?$/, '.') : short
	}
	return date.toLocaleDateString(locale, {day: 'numeric', month: 'short'})
}
