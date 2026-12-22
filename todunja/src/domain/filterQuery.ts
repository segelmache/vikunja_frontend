import type {Label, Project, Task} from '@/api/generated'
import {addDays, parseDue, startOfDay} from './dates'
import {toUiPriority, type UiPriority} from './priority'
import {descendantIds} from './projectTree'

// Todoist-style filter queries ("@dringend & !@wichtig"). They are evaluated here, on the loaded
// tasks, and also translated to Vikunja's filter language so other clients can use the saved filter.
export type FilterNode =
	| {type: 'and' | 'or', nodes: FilterNode[]}
	| {type: 'not', node: FilterNode}
	| {type: 'all'}
	| {type: 'label', id: number}
	// "ids" are all labels there are, which is how Vikunja has to be asked.
	| {type: 'noLabel', ids: number[]}
	| {type: 'project', ids: number[]}
	| {type: 'priority', level: UiPriority}
	| {type: 'text', text: string}
	// Days relative to today; `from` is inclusive, `to` exclusive. A missing bound is open.
	| {type: 'due', from?: number, to?: number}
	| {type: 'noDate'}
	| {type: 'recurring'}

export interface FilterContext {
	labels: Pick<Label, 'id' | 'title'>[]
	projects: Pick<Project, 'id' | 'title' | 'parent_project_id'>[]
}

export type FilterErrorCode = 'empty' | 'syntax' | 'label' | 'project' | 'term'

export class FilterQueryError extends Error {
	constructor(readonly code: FilterErrorCode, readonly term = '') {
		super(`${code}: ${term}`)
	}
}

// --- parsing ------------------------------------------------------------------------------------

type Token = {kind: '&' | '|' | '!' | '(' | ')'} | {kind: 'term', text: string}

// A term runs up to the next operator, so names may contain spaces. "!" only negates at the start of
// a term, and a backslash takes the next character literally ("#One \& Two").
function tokenize(query: string): Token[] {
	const tokens: Token[] = []
	let term = ''
	const flush = () => {
		if (term.trim()) {
			tokens.push({kind: 'term', text: term.trim()})
		}
		term = ''
	}
	for (let i = 0; i < query.length; i++) {
		const c = query[i]!
		if (c === '\\' && i + 1 < query.length) {
			term += query[++i]
		} else if (c === '&' || c === '|' || c === '(' || c === ')' || (c === '!' && !term.trim())) {
			flush()
			tokens.push({kind: c})
		} else {
			term += c
		}
	}
	flush()
	return tokens
}

const WORDS: [RegExp, FilterNode][] = [
	[/^(view all|all|alle|alle anzeigen|alle aufgaben)$/, {type: 'all'}],
	[/^(today|heute)$/, {type: 'due', from: 0, to: 1}],
	[/^(tomorrow|morgen)$/, {type: 'due', from: 1, to: 2}],
	[/^(yesterday|gestern)$/, {type: 'due', from: -1, to: 0}],
	[/^(overdue|over due|od|überfällig)$/, {type: 'due', to: 0}],
	[/^(no date|no due date|kein datum|ohne datum)$/, {type: 'noDate'}],
	[/^(recurring|wiederkehrend)$/, {type: 'recurring'}],
]

const same = (a: string | undefined, b: string) => (a ?? '').trim().toLowerCase() === b.trim().toLowerCase()

function parseTerm(term: string, ctx: FilterContext): FilterNode {
	const text = term.toLowerCase().replace(/\s+/g, ' ')

	if (term.startsWith('@')) {
		const label = ctx.labels.find(l => same(l.title, term.slice(1)))
		if (!label?.id) {
			throw new FilterQueryError('label', term.slice(1))
		}
		return {type: 'label', id: label.id}
	}

	if (term.startsWith('#')) {
		const withChildren = term.startsWith('##')
		const name = term.slice(withChildren ? 2 : 1)
		const found = ctx.projects.filter(p => (p.id ?? 0) > 0 && same(p.title, name))
		if (!found.length) {
			throw new FilterQueryError('project', name)
		}
		const ids = found.flatMap(p => withChildren ? [...descendantIds(ctx.projects as Project[], p.id!)] : [p.id!])
		return {type: 'project', ids: [...new Set(ids)]}
	}

	const priority = text.match(/^p([1-4])$/)
	if (priority) {
		return {type: 'priority', level: Number(priority[1]) as UiPriority}
	}

	const days = text.match(/^(?:next |nächste |die nächsten )?(\d{1,4}) (?:days?|tagen?|tage?)$/)
	if (days) {
		return {type: 'due', from: 0, to: Number(days[1])}
	}

	const search = term.match(/^(?:search|suche)\s*:\s*(.+)$/i)
	if (search) {
		return {type: 'text', text: search[1]!.trim()}
	}

	const word = WORDS.find(([re]) => re.test(text))
	if (word) {
		return word[1]
	}
	if (/^(no labels?|keine etiketten|kein etikett|ohne etikett(en)?)$/.test(text)) {
		return {type: 'noLabel', ids: ctx.labels.flatMap(l => l.id ?? [])}
	}
	// "no priority" is P4, as in the rest of the app.
	if (/^(no priority|keine priorität)$/.test(text)) {
		return {type: 'priority', level: 4}
	}
	throw new FilterQueryError('term', term)
}

// "!" binds tightest, then "&", then "|".
export function parseFilterQuery(query: string, ctx: FilterContext): FilterNode {
	const tokens = tokenize(query)
	if (!tokens.length) {
		throw new FilterQueryError('empty')
	}
	let pos = 0

	const chain = (type: 'and' | 'or', op: '&' | '|', next: () => FilterNode): FilterNode => {
		const nodes = [next()]
		while (tokens[pos]?.kind === op) {
			pos++
			nodes.push(next())
		}
		return nodes.length === 1 ? nodes[0]! : {type, nodes}
	}
	const or = (): FilterNode => chain('or', '|', and)
	const and = (): FilterNode => chain('and', '&', unary)
	const unary = (): FilterNode => {
		const token = tokens[pos++]
		if (token?.kind === '!') {
			return {type: 'not', node: unary()}
		}
		if (token?.kind === '(') {
			const inner = or()
			if (tokens[pos++]?.kind !== ')') {
				throw new FilterQueryError('syntax')
			}
			return inner
		}
		if (token?.kind === 'term') {
			return parseTerm(token.text, ctx)
		}
		throw new FilterQueryError('syntax')
	}

	const node = or()
	if (pos < tokens.length) {
		throw new FilterQueryError('syntax')
	}
	return node
}

// --- evaluation -----------------------------------------------------------------------------------

export function matchesFilter(node: FilterNode, task: Task, now: Date = new Date()): boolean {
	switch (node.type) {
		case 'and':
			return node.nodes.every(n => matchesFilter(n, task, now))
		case 'or':
			return node.nodes.some(n => matchesFilter(n, task, now))
		case 'not':
			return !matchesFilter(node.node, task, now)
		case 'all':
			return true
		case 'label':
			return (task.labels ?? []).some(l => l.id === node.id)
		case 'noLabel':
			return !task.labels?.length
		case 'project':
			return node.ids.includes(task.project_id ?? 0)
		case 'priority':
			return toUiPriority(task.priority) === node.level
		case 'text':
			return (task.title ?? '').toLowerCase().includes(node.text.toLowerCase())
		case 'noDate':
			return parseDue(task.due_date) === null
		case 'recurring':
			return isRecurring(task)
		case 'due': {
			const due = parseDue(task.due_date)
			const today = startOfDay(now)
			return due !== null
				&& (node.from === undefined || due >= addDays(today, node.from))
				&& (node.to === undefined || due < addDays(today, node.to))
		}
	}
}

// Repeat mode 1 is "monthly", which needs no interval.
const isRecurring = (task: Task): boolean => (task.repeat_after ?? 0) > 0 || Number(task.repeat_mode ?? 0) === 1

// --- translation to Vikunja's filter language -------------------------------------------------------

export interface VikunjaFilter {
	filter: string
	filter_include_nulls: boolean
}

// Vikunja's stored dates compare unreliably at the exact boundary, so bounds sit one second earlier.
const day = (offset: number) => `now/d${offset === 0 ? '' : `${offset > 0 ? '+' : ''}${offset}d`}-1s`

const PRIORITY_VALUES: Record<UiPriority, string> = {1: '4, 5', 2: '3', 3: '2', 4: '0, 1'}
const LONG_AGO = '2000-01-01T00:00:00Z'
const NEVER = 'id = 0'
const ALWAYS = 'id > 0'

// Vikunja cannot ask for "no value" per condition, only for the whole filter. That would also let
// tasks without labels or priority through, so it is only used when no such condition is present;
// otherwise undated tasks are missing for other clients (Todunja itself evaluates the query exactly).
export function toVikunjaFilter(node: FilterNode): VikunjaFilter {
	let wantsNulls = false
	let nullSensitive = false

	const join = (parts: string[], op: '&&' | '||') => parts.length === 1 ? parts[0]! : `(${parts.join(` ${op} `)})`

	// There is no negation of a group, so "not" is pushed down to the single conditions.
	const build = (n: FilterNode, negated: boolean): string => {
		switch (n.type) {
			case 'and':
			case 'or':
				return join(n.nodes.map(c => build(c, negated)), (n.type === 'and') !== negated ? '&&' : '||')
			case 'not':
				return build(n.node, !negated)
			case 'all':
				return negated ? NEVER : ALWAYS
			case 'label':
				nullSensitive ||= !negated
				return `labels ${negated ? 'not in' : 'in'} ${n.id}`
			case 'noLabel':
				nullSensitive ||= negated
				if (!n.ids.length) {
					return negated ? NEVER : ALWAYS
				}
				return `labels ${negated ? 'in' : 'not in'} ${n.ids.join(', ')}`
			case 'project':
				return `project_id ${negated ? 'not in' : 'in'} ${n.ids.join(', ')}`
			case 'priority':
				nullSensitive ||= (n.level === 4) === negated
				return `priority ${negated ? 'not in' : 'in'} ${PRIORITY_VALUES[n.level]}`
			case 'text':
				// There is no "not like", so a negated search does not narrow the filter for other clients.
				// Quotes and backslashes would end the value; "_" matches any single character.
				return negated
					? ALWAYS
					: `title like "${n.text.replace(/["\\]/g, '_')}"`
			case 'noDate':
				if (negated) {
					return `due_date > ${LONG_AGO}`
				}
				wantsNulls = true
				return `due_date < ${LONG_AGO}`
			case 'recurring':
				nullSensitive ||= !negated
				// The repeat mode cannot be filtered, so other clients miss monthly repeats.
				return negated ? 'repeat_after = 0' : 'repeat_after > 0'
			case 'due':
				return due(n, negated)
		}
	}

	const due = (n: {from?: number, to?: number}, negated: boolean): string => {
		if (!negated) {
			return join([
				n.from === undefined ? `due_date > ${LONG_AGO}` : `due_date > ${day(n.from)}`,
				...(n.to === undefined ? [] : [`due_date < ${day(n.to)}`]),
			], '&&')
		}
		wantsNulls = true
		return join([
			...(n.from === undefined ? [`due_date < ${LONG_AGO}`] : [`due_date < ${day(n.from)}`]),
			...(n.to === undefined ? [] : [`due_date > ${day(n.to)}`]),
		], '||')
	}

	const filter = `done = false && ${build(node, false)}`
	return {filter, filter_include_nulls: wantsNulls && !nullSensitive}
}
