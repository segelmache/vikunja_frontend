import type {TaskReminder} from '@/api/generated'
import {currentLocale, tIn} from '@/i18n'

export type RelativeTo = 'due_date' | 'start_date' | 'end_date'

// Offered when the task has a due date; seconds relative to it (negative = before).
export const RELATIVE_PRESETS: {key: string, seconds: number}[] = [
	{key: 'atDue', seconds: 0},
	{key: 'min10', seconds: -600},
	{key: 'hour1', seconds: -3600},
	{key: 'day1', seconds: -86400},
]

export const presetLabel = (key: string, locale: string = currentLocale()): string => tIn(locale, `reminder.preset.${key}`)

const NONE = '0001-01-01T00:00:00Z'

export const isRelative = (r: TaskReminder): boolean => !!r.relative_to

export function describeReminder(r: TaskReminder, locale: string = currentLocale()): string {
	if (isRelative(r)) {
		const preset = RELATIVE_PRESETS.find(p => p.seconds === (r.relative_period ?? 0))
		if (preset) {
			return presetLabel(preset.key, locale)
		}
		const minutes = Math.abs(r.relative_period ?? 0) / 60
		return tIn(locale, (r.relative_period ?? 0) < 0 ? 'reminder.minBefore' : 'reminder.minAfter', {n: minutes})
	}
	const date = r.reminder && r.reminder !== NONE ? new Date(r.reminder) : null
	return date && !Number.isNaN(date.getTime())
		? date.toLocaleString(locale, {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})
		: ''
}

export const sameReminder = (a: TaskReminder, b: TaskReminder): boolean =>
	(a.reminder ?? '') === (b.reminder ?? '') && (a.relative_to ?? '') === (b.relative_to ?? '') && (a.relative_period ?? 0) === (b.relative_period ?? 0)

export const withReminder = (list: TaskReminder[] | null | undefined, add: TaskReminder): TaskReminder[] =>
	(list ?? []).some(r => sameReminder(r, add)) ? [...(list ?? [])] : [...(list ?? []), add]

export const withoutReminder = (list: TaskReminder[] | null | undefined, remove: TaskReminder): TaskReminder[] =>
	(list ?? []).filter(r => !sameReminder(r, remove))
