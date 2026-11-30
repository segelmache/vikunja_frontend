import type {Project} from '@/api/generated'
import {parseTaskText, PrefixMode} from '.'
import {normalizeGerman} from '../germanDates'
import {REPEAT_TYPES, type IRepeatAfter} from '../repeat'
import {SECONDS_A_DAY, SECONDS_A_HOUR, SECONDS_A_MINUTE, SECONDS_A_WEEK} from '../constants'

export interface QuickAddResult {
	title: string
	projectId: number
	// What the text asked for but could not be matched.
	unknownProject: string | null
	dueDate: Date | null
	priority: number | null
	labels: string[]
	repeat: {repeat_after: number, repeat_mode: number} | null
}

// Todunja writes priorities as p1..p4; the shared parser understands "!<vikunja priority>".
const UI_TO_VIKUNJA = {1: 4, 2: 3, 3: 2, 4: 1} as const

export function normalizePriorityTokens(text: string): string {
	return text.replace(/(^|\s)p([1-4])(?=\s|$)/gi, (_, lead: string, level: string) =>
		`${lead}!${UI_TO_VIKUNJA[Number(level) as 1 | 2 | 3 | 4]}`)
}

export function repeatToVikunja(repeat: IRepeatAfter): {repeat_after: number, repeat_mode: number} {
	const {type, amount} = repeat
	switch (type) {
		case REPEAT_TYPES.Months:
			// Vikunja only repeats monthly by calendar month (mode 1); "every 3 months" is not representable.
			return {repeat_after: 0, repeat_mode: 1}
		case REPEAT_TYPES.Years:
			return {repeat_after: amount * 365 * SECONDS_A_DAY, repeat_mode: 0}
		case REPEAT_TYPES.Weeks:
			return {repeat_after: amount * SECONDS_A_WEEK, repeat_mode: 0}
		case REPEAT_TYPES.Days:
			return {repeat_after: amount * SECONDS_A_DAY, repeat_mode: 0}
		case REPEAT_TYPES.Hours:
			return {repeat_after: amount * SECONDS_A_HOUR, repeat_mode: 0}
		case REPEAT_TYPES.Minutes:
			return {repeat_after: amount * SECONDS_A_MINUTE, repeat_mode: 0}
		default:
			return {repeat_after: amount, repeat_mode: 0}
	}
}

export function matchProject(name: string, projects: Project[]): Project | null {
	const wanted = name.trim().toLowerCase()
	const candidates = projects.filter(p => (p.id ?? 0) > 0 && !p.is_archived)
	const exact = candidates.find(p => p.title?.toLowerCase() === wanted)
	if (exact) {
		return exact
	}
	const starts = candidates.filter(p => p.title?.toLowerCase().startsWith(wanted))
	return starts.length === 1 ? starts[0]! : null
}

export function resolveQuickAdd(
	input: string,
	ctx: {projects: Project[], defaultProjectId: number, now?: Date},
): QuickAddResult {
	const prepared = normalizePriorityTokens(input)
	const parse = (text: string) => parseTaskText(text, PrefixMode.Todoist, ctx.now ? new Date(ctx.now) : undefined)
	let parsed = parse(prepared)
	// German phrases ("morgen", "jeden Montag") are rewritten to English for the parser. Only trust
	// that when it actually found a date or repeat, so ordinary words are never rewritten in titles.
	if (!parsed.date && !parsed.repeats) {
		const german = parse(normalizeGerman(prepared))
		if (german.date || german.repeats) {
			parsed = german
		}
	}
	const project = parsed.project ? matchProject(parsed.project, ctx.projects) : null
	return {
		title: parsed.text.trim(),
		projectId: project?.id ?? ctx.defaultProjectId,
		unknownProject: parsed.project && !project ? parsed.project : null,
		dueDate: parsed.date,
		priority: parsed.priority,
		labels: parsed.labels,
		repeat: parsed.repeats ? repeatToVikunja(parsed.repeats) : null,
	}
}
