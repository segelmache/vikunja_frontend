// Turns Vikunja's OpenAPI description of the general user settings into form fields, so a
// setting added to Vikunja shows up without a frontend change. Known fields get a fitting
// widget and a place in a section; unknown writable fields land in "more".

export type FieldKind = 'boolean' | 'integer' | 'number' | 'string' | 'enum'

export interface FieldSpec {
	key: string
	kind: FieldKind
	description: string
	format?: string
	enum?: (string | number)[]
	min?: number
	max?: number
}

export type Widget = 'switch' | 'text' | 'number' | 'time' | 'select' | 'weekday' | 'timezone' | 'project' | 'language'
export type SectionId = 'account' | 'general' | 'reminders' | 'privacy' | 'more'

export const SECTION_ORDER: SectionId[] = ['account', 'general', 'reminders', 'privacy', 'more']

export interface PlacedField extends FieldSpec {
	section: SectionId
	widget: Widget
}

// Where Todunja knows a field, it decides the section and the widget. `fallback` is used when
// the schema cannot be loaded (offline, old server), so the known settings still work.
interface Known {
	section: SectionId
	widget?: Widget
	fallback: Omit<FieldSpec, 'key'>
}

const KNOWN: Record<string, Known> = {
	name: {section: 'account', widget: 'text', fallback: {kind: 'string', description: 'The full name of the user.'}},
	language: {section: 'general', widget: 'language', fallback: {kind: 'string', description: 'The user\'s language.'}},
	timezone: {section: 'general', widget: 'timezone', fallback: {kind: 'string', description: 'The user\'s time zone.'}},
	week_start: {section: 'general', widget: 'weekday', fallback: {kind: 'integer', description: 'The day the week starts on.'}},
	default_project_id: {section: 'general', widget: 'project', fallback: {kind: 'integer', description: 'Project new tasks are filed under.'}},
	email_reminders_enabled: {section: 'reminders', widget: 'switch', fallback: {kind: 'boolean', description: 'Send email reminders of tasks.'}},
	overdue_tasks_reminders_enabled: {section: 'reminders', widget: 'switch', fallback: {kind: 'boolean', description: 'Email about overdue tasks each morning.'}},
	overdue_tasks_reminders_time: {section: 'reminders', widget: 'time', fallback: {kind: 'string', description: 'Time of the overdue summary, as HH:MM.'}},
	discoverable_by_name: {section: 'privacy', widget: 'switch', fallback: {kind: 'boolean', description: 'Others can find you by name.'}},
	discoverable_by_email: {section: 'privacy', widget: 'switch', fallback: {kind: 'boolean', description: 'Others can find you by exact email.'}},
}

// Managed elsewhere in the app or by the server; never shown as a generic field.
const HIDDEN = new Set(['$schema', 'frontend_settings', 'extra_settings_links'])

export const KNOWN_KEYS = Object.keys(KNOWN)

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

// Follows "#/components/schemas/X" references (also nested ones).
function resolve(doc: Json, node: unknown, depth = 0): Json | undefined {
	if (!isObject(node) || depth > 8) {
		return undefined
	}
	const ref = node.$ref
	if (typeof ref !== 'string') {
		return node
	}
	let target: unknown = doc
	for (const part of ref.replace(/^#\//, '').split('/')) {
		target = isObject(target) ? target[part] : undefined
	}
	return resolve(doc, target, depth + 1)
}

// 3.1 writes nullable as ["integer", "null"] or anyOf; either way take the non-null type.
function plainType(doc: Json, prop: Json): {type?: string, node: Json} {
	const t = prop.type
	if (typeof t === 'string') {
		return {type: t, node: prop}
	}
	if (Array.isArray(t)) {
		return {type: t.find((x): x is string => typeof x === 'string' && x !== 'null'), node: prop}
	}
	for (const alt of [...(Array.isArray(prop.anyOf) ? prop.anyOf : []), ...(Array.isArray(prop.oneOf) ? prop.oneOf : [])]) {
		const resolved = resolve(doc, alt)
		if (resolved && resolved.type !== 'null') {
			return plainType(doc, {...resolved, description: prop.description ?? resolved.description})
		}
	}
	return {node: prop}
}

function toField(doc: Json, key: string, raw: unknown): FieldSpec | null {
	const prop = resolve(doc, raw)
	if (!prop || prop.readOnly === true) {
		return null
	}
	const {type, node} = plainType(doc, prop)
	const base = {key, description: typeof node.description === 'string' ? node.description : '', format: typeof node.format === 'string' ? node.format : undefined}
	if (Array.isArray(node.enum) && node.enum.every(v => typeof v === 'string' || typeof v === 'number')) {
		return {...base, kind: 'enum', enum: node.enum as (string | number)[]}
	}
	const range = {
		min: typeof node.minimum === 'number' ? node.minimum : undefined,
		max: typeof node.maximum === 'number' ? node.maximum : undefined,
	}
	switch (type) {
		case 'boolean': return {...base, kind: 'boolean'}
		case 'integer': return {...base, kind: 'integer', ...range}
		case 'number': return {...base, kind: 'number', ...range}
		case 'string': return {...base, kind: 'string'}
		// Objects and arrays have no generic editor.
		default: return null
	}
}

const SETTINGS_PATH = '/user/settings/general'

// The writable fields of the general settings, in the order the server declares them.
// Returns null when the document does not describe them (so the caller can fall back).
export function extractFields(doc: unknown, path = SETTINGS_PATH): FieldSpec[] | null {
	if (!isObject(doc) || !isObject(doc.paths)) {
		return null
	}
	const op = (doc.paths[path] as Json | undefined)?.get
	const content = isObject(op) && isObject(op.responses) && isObject(op.responses['200'])
		? (op.responses['200'] as Json).content
		: undefined
	const json = isObject(content) ? (content['application/json'] as Json | undefined) : undefined
	const schema = resolve(doc, json?.schema)
	if (!schema || !isObject(schema.properties)) {
		return null
	}
	return Object.entries(schema.properties)
		.filter(([key]) => !HIDDEN.has(key))
		.map(([key, raw]) => toField(doc, key, raw))
		.filter((f): f is FieldSpec => f !== null)
}

export const fallbackFields = (): FieldSpec[] =>
	Object.entries(KNOWN).map(([key, known]) => ({key, ...known.fallback}))

const defaultWidget = (f: FieldSpec): Widget => {
	switch (f.kind) {
		case 'boolean': return 'switch'
		case 'enum': return 'select'
		case 'integer':
		case 'number': return 'number'
		default: return f.key.endsWith('_time') || /HH:MM/i.test(f.description) ? 'time' : 'text'
	}
}

export function placeFields(fields: FieldSpec[]): Record<SectionId, PlacedField[]> {
	const out: Record<SectionId, PlacedField[]> = {account: [], general: [], reminders: [], privacy: [], more: []}
	for (const f of fields) {
		const known = KNOWN[f.key]
		out[known?.section ?? 'more'].push({...f, section: known?.section ?? 'more', widget: known?.widget ?? defaultWidget(f)})
	}
	// Known fields keep the order they are declared in here, not the server's.
	const rank = (k: string) => KNOWN_KEYS.indexOf(k)
	for (const id of SECTION_ORDER.filter(s => s !== 'more')) {
		out[id].sort((a, b) => rank(a.key) - rank(b.key))
	}
	return out
}

// "overdue_tasks_reminders_time" -> "Overdue tasks reminders time"
export const humanize = (key: string): string => {
	const text = key.replace(/_id$/, '').replace(/[_-]+/g, ' ').trim()
	return text.charAt(0).toUpperCase() + text.slice(1)
}

// Only the parts of the value the field can hold; empty text for a time/number clears it.
export function parseValue(field: PlacedField, raw: string | boolean): string | number | boolean | null {
	if (typeof raw === 'boolean') {
		return raw
	}
	if (field.kind === 'integer' || field.kind === 'number' || (field.kind === 'enum' && field.enum?.every(v => typeof v === 'number'))) {
		if (raw.trim() === '') {
			return null
		}
		const n = Number(raw)
		return Number.isFinite(n) ? (field.kind === 'integer' ? Math.trunc(n) : n) : null
	}
	return raw
}
