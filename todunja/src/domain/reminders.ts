import type {TaskReminder} from '@/api/generated'

export type RelativeTo = 'due_date' | 'start_date' | 'end_date'

// Offered when the task has a due date; seconds relative to it (negative = before).
export const RELATIVE_PRESETS: {label: string, seconds: number}[] = [
	{label: 'Zur Fälligkeit', seconds: 0},
	{label: '10 Minuten vorher', seconds: -600},
	{label: '1 Stunde vorher', seconds: -3600},
	{label: '1 Tag vorher', seconds: -86400},
]

const NONE = '0001-01-01T00:00:00Z'

export const isRelative = (r: TaskReminder): boolean => !!r.relative_to

export function describeReminder(r: TaskReminder, locale = 'de'): string {
	if (isRelative(r)) {
		const preset = RELATIVE_PRESETS.find(p => p.seconds === (r.relative_period ?? 0))
		if (preset) {
			return preset.label
		}
		const minutes = Math.abs(r.relative_period ?? 0) / 60
		return `${minutes} Min ${(r.relative_period ?? 0) < 0 ? 'vorher' : 'danach'}`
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
