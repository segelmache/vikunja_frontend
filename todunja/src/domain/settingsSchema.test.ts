import {describe, expect, it} from 'vitest'
import {extractFields, fallbackFields, humanize, parseValue, placeFields, type PlacedField} from './settingsSchema'

const doc = (properties: Record<string, unknown>) => ({
	paths: {'/user/settings/general': {get: {responses: {200: {content: {'application/json': {schema: {$ref: '#/components/schemas/Settings'}}}}}}}},
	components: {schemas: {Settings: {type: 'object', properties}}},
})

describe('extractFields', () => {
	it('reads writable fields and skips read-only, hidden and structured ones', () => {
		const fields = extractFields(doc({
			$schema: {type: 'string', readOnly: true},
			name: {type: 'string', description: 'The name'},
			week_start: {type: 'integer', description: 'Day', minimum: 0, maximum: 6},
			email_reminders_enabled: {type: 'boolean'},
			frontend_settings: {},
			extra_settings_links: {type: 'object', readOnly: true},
			tags: {type: 'array', items: {type: 'string'}},
			created: {type: 'string', readOnly: true},
		}))
		expect(fields?.map(f => f.key)).toEqual(['name', 'week_start', 'email_reminders_enabled'])
		expect(fields?.[1]).toMatchObject({kind: 'integer', min: 0, max: 6, description: 'Day'})
	})

	it('understands nullable types, refs and enums', () => {
		const d = doc({
			default_project_id: {type: ['integer', 'null']},
			theme: {anyOf: [{$ref: '#/components/schemas/Theme'}, {type: 'null'}], description: 'Look'},
		})
		;(d.components.schemas as Record<string, unknown>).Theme = {type: 'string', enum: ['light', 'dark']}
		const fields = extractFields(d)
		expect(fields?.[0]).toMatchObject({key: 'default_project_id', kind: 'integer'})
		expect(fields?.[1]).toMatchObject({key: 'theme', kind: 'enum', enum: ['light', 'dark'], description: 'Look'})
	})

	it('returns null when the document does not describe the settings', () => {
		expect(extractFields(null)).toBeNull()
		expect(extractFields({paths: {}})).toBeNull()
		expect(extractFields({paths: {'/user/settings/general': {get: {}}}})).toBeNull()
	})
})

describe('placeFields', () => {
	it('puts known fields in their section and unknown ones into "more"', () => {
		const placed = placeFields(extractFields(doc({
			future_flag: {type: 'boolean', description: 'New'},
			timezone: {type: 'string'},
			name: {type: 'string'},
			overdue_tasks_reminders_time: {type: 'string'},
			quiet_hours: {type: 'string', description: 'Format HH:MM'},
			max_items: {type: 'integer'},
		}))!)
		expect(placed.account.map(f => f.key)).toEqual(['name'])
		expect(placed.general[0]).toMatchObject({key: 'timezone', widget: 'timezone'})
		expect(placed.reminders[0].widget).toBe('time')
		expect(placed.more.map(f => [f.key, f.widget])).toEqual([['future_flag', 'switch'], ['quiet_hours', 'time'], ['max_items', 'number']])
	})

	it('keeps the order of the known fields, not the server\'s', () => {
		const placed = placeFields(extractFields(doc({
			default_project_id: {type: 'integer'},
			week_start: {type: 'integer'},
			timezone: {type: 'string'},
		}))!)
		expect(placed.general.map(f => f.key)).toEqual(['timezone', 'week_start', 'default_project_id'])
	})

	it('has a fallback for every known field', () => {
		const placed = placeFields(fallbackFields())
		expect(placed.more).toEqual([])
		expect(Object.values(placed).flat()).toHaveLength(fallbackFields().length)
	})
})

describe('humanize', () => {
	it('makes a readable label from a key', () => {
		expect(humanize('overdue_tasks_reminders_time')).toBe('Overdue tasks reminders time')
		expect(humanize('default_project_id')).toBe('Default project')
	})
})

describe('parseValue', () => {
	const field = (kind: PlacedField['kind']): PlacedField => ({key: 'k', kind, description: '', section: 'more', widget: 'text'})
	it('converts text to the field type', () => {
		expect(parseValue(field('integer'), '3.7')).toBe(3)
		expect(parseValue(field('number'), '3.5')).toBe(3.5)
		expect(parseValue(field('integer'), '')).toBeNull()
		expect(parseValue(field('string'), 'x')).toBe('x')
		expect(parseValue(field('boolean'), true)).toBe(true)
	})
})
