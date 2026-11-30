import {describe, expect, it} from 'vitest'
import {de} from './de'
import {en} from './en'
import {currentLocale, i18n, resolveLocale, t} from '.'
import {dateHint, buildMonth} from '@/domain/calendar'
import {formatDue} from '@/domain/dates'
import {dayTitle, weekdayInitials} from '@/domain/grouping'
import {describeRepeat, NO_REPEAT} from '@/domain/recurrence'
import {describeReminder} from '@/domain/reminders'
import {groupTasks} from '@/domain/viewOptions'

const now = new Date(2026, 10, 30, 12, 0)

// Same set of keys (the type already enforces it for en; this also catches empty strings).
const keys = (o: object, prefix = ''): string[] => Object.entries(o).flatMap(([k, v]) =>
	typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`])

describe('messages', () => {
	it('have the same keys and no empty text in both languages', () => {
		expect(keys(en).sort()).toEqual(keys(de).sort())
		for (const messages of [de, en]) {
			const flat = (o: object): string[] => Object.values(o).flatMap(v => typeof v === 'object' ? flat(v) : [v as string])
			expect(flat(messages).every(s => s.length > 0)).toBe(true)
		}
	})
})

describe('locale choice', () => {
	it('follows the browser unless set', () => {
		expect(resolveLocale('auto', 'de-AT')).toBe('de')
		expect(resolveLocale('auto', 'en-GB')).toBe('en')
		expect(resolveLocale('auto', 'fr-FR')).toBe('en')
		expect(resolveLocale('de', 'en-US')).toBe('de')
		expect(resolveLocale('en', 'de-DE')).toBe('en')
	})

	it('translates with the active locale', () => {
		expect(currentLocale()).toBe('de')
		expect(t('nav.today')).toBe('Heute')
		i18n.global.locale.value = 'en'
		expect(t('nav.today')).toBe('Today')
		expect(t('common.taskCount', {count: 1}, 1)).toBe('1 task')
		expect(t('common.taskCount', {count: 3}, 3)).toBe('3 tasks')
		i18n.global.locale.value = 'de'
		expect(t('common.taskCount', {count: 1}, 1)).toBe('1 Aufgabe')
	})
})

describe('English output of the formatters', () => {
	it('formats due dates', () => {
		expect(formatDue(new Date(2026, 10, 30).toISOString(), now, 'en')?.text).toBe('Today')
		expect(formatDue(new Date(2026, 11, 1, 9, 30).toISOString(), now, 'en')?.text).toMatch(/^Tomorrow 0?9:30/)
		expect(formatDue(new Date(2026, 11, 3).toISOString(), now, 'en')?.text).toBe('Thursday')
	})

	it('titles days', () => {
		expect(dayTitle(new Date(2026, 10, 30), now, 'en')).toBe('Nov 30 · Today · Monday')
		expect(dayTitle(new Date(2026, 11, 1), now, 'en')).toBe('Dec 1 · Tomorrow · Tuesday')
	})

	it('describes repeats', () => {
		expect(describeRepeat({...NO_REPEAT, kind: 'daily'}, 'en')).toBe('Daily')
		expect(describeRepeat({...NO_REPEAT, kind: 'weekly', fromCompletion: true}, 'en')).toBe('Weekly (from completion)')
		expect(describeRepeat({...NO_REPEAT, kind: 'custom', amount: 1, unit: 'days'}, 'en')).toBe('Every 1 day')
		expect(describeRepeat({...NO_REPEAT, kind: 'custom', amount: 3, unit: 'weeks'}, 'en')).toBe('Every 3 weeks')
		expect(describeRepeat({...NO_REPEAT, kind: 'custom', amount: 3, unit: 'weeks'}, 'de')).toBe('Alle 3 Wochen')
	})

	it('describes reminders, weekdays and months', () => {
		expect(describeReminder({relative_to: 'due_date', relative_period: -3600}, 'en')).toBe('1 hour before')
		expect(describeReminder({relative_to: 'due_date', relative_period: -1800}, 'en')).toBe('30 min before')
		expect(weekdayInitials('en')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S'])
		expect(weekdayInitials('de')).toEqual(['M', 'D', 'M', 'D', 'F', 'S', 'S'])
		expect(buildMonth(2026, 11, 'en').label).toBe('December 2026')
		expect(dateHint(new Date(2026, 11, 2), now, 'en')).toBe('Wed')
	})

	it('names groups', () => {
		i18n.global.locale.value = 'en'
		const groups = groupTasks([{id: 1, title: 'a', priority: 0}], 'priority', {projects: []})
		expect(groups[0]!.title).toBe('No priority')
		i18n.global.locale.value = 'de'
	})
})
