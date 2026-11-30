import type {Task} from '@/api/generated'
import {addDays, dueBucket, parseDue, startOfDay} from './dates'
import {currentLocale, tIn} from '@/i18n'

const pad = (n: number) => String(n).padStart(2, '0')

export const dayKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Earlier first, then higher priority, then creation order.
export function sortTasks(tasks: Task[]): Task[] {
	return [...tasks].sort((a, b) =>
		(parseDue(a.due_date)?.getTime() ?? Infinity) - (parseDue(b.due_date)?.getTime() ?? Infinity) ||
		(b.priority ?? 0) - (a.priority ?? 0) ||
		(a.id ?? 0) - (b.id ?? 0))
}

export interface DayGroups {
	undated: Task[]
	overdue: Task[]
	// Days that have tasks, in ascending order.
	days: {date: Date, key: string, tasks: Task[]}[]
}

// `sorter` orders tasks inside each section; the days themselves are always chronological.
export function groupByDay(tasks: Task[], now: Date = new Date(), sorter: (tasks: Task[]) => Task[] = sortTasks): DayGroups {
	const groups: DayGroups = {undated: [], overdue: [], days: []}
	const byKey = new Map<string, {date: Date, key: string, tasks: Task[]}>()
	for (const task of sorter(tasks)) {
		const due = parseDue(task.due_date)
		const bucket = dueBucket(task.due_date, now)
		if (!due) {
			groups.undated.push(task)
		} else if (bucket === 'overdue') {
			groups.overdue.push(task)
		} else {
			const date = startOfDay(due)
			const key = dayKey(date)
			if (!byKey.has(key)) {
				const entry = {date, key, tasks: []}
				byKey.set(key, entry)
				groups.days.push(entry)
			}
			byKey.get(key)!.tasks.push(task)
		}
	}
	groups.days.sort((a, b) => a.date.getTime() - b.date.getTime())
	return groups
}

// "30. Nov. · Heute · Montag", "3. Dez. · Donnerstag"
export function dayTitle(date: Date, now: Date = new Date(), locale: string = currentLocale()): string {
	const day = date.toLocaleDateString(locale, {day: 'numeric', month: 'short'})
	const weekday = date.toLocaleDateString(locale, {weekday: 'long'})
	const diff = Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / 86_400_000)
	const relative = diff === 0 ? tIn(locale, 'common.today') : diff === 1 ? tIn(locale, 'common.tomorrow') : null
	return [day, relative, weekday].filter(Boolean).join(' · ')
}

// The seven days (Monday first) of the week containing `date`.
export function weekOf(date: Date): Date[] {
	const start = startOfDay(date)
	const monday = addDays(start, -((start.getDay() + 6) % 7))
	return Array.from({length: 7}, (_, i) => addDays(monday, i))
}

// Single letters, Monday first (a fixed Monday is used only to get the weekday names).
export const weekdayInitials = (locale: string = currentLocale()): string[] =>
	Array.from({length: 7}, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale, {weekday: 'narrow'}))

export function countByDay(tasks: Task[]): Record<string, number> {
	const counts: Record<string, number> = {}
	for (const task of tasks) {
		const due = parseDue(task.due_date)
		if (due) {
			const key = dayKey(due)
			counts[key] = (counts[key] ?? 0) + 1
		}
	}
	return counts
}
