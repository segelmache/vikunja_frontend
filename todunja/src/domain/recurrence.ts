import {SECONDS_A_DAY, SECONDS_A_HOUR, SECONDS_A_WEEK} from './constants'

// Vikunja repeats by a fixed interval (repeat_mode 0), by calendar month (1), or by a fixed
// interval counted from the day of completion (2). Patterns like "every weekday" do not exist.
export type RepeatKind = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'
export type RepeatUnit = 'hours' | 'days' | 'weeks'

export interface RepeatChoice {
	kind: RepeatKind
	amount: number
	unit: RepeatUnit
	fromCompletion: boolean
}

export interface RepeatFields {
	repeat_after: number
	repeat_mode: number
}

export const NO_REPEAT: RepeatChoice = {kind: 'none', amount: 1, unit: 'days', fromCompletion: false}

const SECONDS: Record<RepeatUnit, number> = {hours: SECONDS_A_HOUR, days: SECONDS_A_DAY, weeks: SECONDS_A_WEEK}
const YEAR = 365 * SECONDS_A_DAY

export function toRepeatFields(choice: RepeatChoice): RepeatFields {
	switch (choice.kind) {
		case 'none':
			return {repeat_after: 0, repeat_mode: 0}
		case 'monthly':
			return {repeat_after: 0, repeat_mode: 1}
		default: {
			const seconds = {
				daily: SECONDS_A_DAY,
				weekly: SECONDS_A_WEEK,
				yearly: YEAR,
				custom: Math.max(1, Math.round(choice.amount)) * SECONDS[choice.unit],
			}[choice.kind]
			return {repeat_after: seconds, repeat_mode: choice.fromCompletion ? 2 : 0}
		}
	}
}

export function fromRepeatFields(after: number | undefined, mode: number | undefined): RepeatChoice {
	if (mode === 1) {
		return {...NO_REPEAT, kind: 'monthly'}
	}
	const seconds = after ?? 0
	if (seconds <= 0) {
		return NO_REPEAT
	}
	const fromCompletion = mode === 2
	const base = {fromCompletion}
	if (seconds === SECONDS_A_DAY) {
		return {...NO_REPEAT, ...base, kind: 'daily'}
	}
	if (seconds === SECONDS_A_WEEK) {
		return {...NO_REPEAT, ...base, kind: 'weekly'}
	}
	if (seconds === YEAR) {
		return {...NO_REPEAT, ...base, kind: 'yearly'}
	}
	if (seconds % SECONDS_A_WEEK === 0) {
		return {kind: 'custom', amount: seconds / SECONDS_A_WEEK, unit: 'weeks', ...base}
	}
	if (seconds % SECONDS_A_DAY === 0) {
		return {kind: 'custom', amount: seconds / SECONDS_A_DAY, unit: 'days', ...base}
	}
	return {kind: 'custom', amount: Math.max(1, Math.round(seconds / SECONDS_A_HOUR)), unit: 'hours', ...base}
}

const UNIT_LABEL: Record<RepeatUnit, [string, string]> = {
	hours: ['Stunde', 'Stunden'],
	days: ['Tag', 'Tage'],
	weeks: ['Woche', 'Wochen'],
}

export function describeRepeat(choice: RepeatChoice): string {
	const suffix = choice.fromCompletion && choice.kind !== 'monthly' ? ' (ab Erledigung)' : ''
	switch (choice.kind) {
		case 'none':
			return 'Keine'
		case 'daily':
			return `Täglich${suffix}`
		case 'weekly':
			return `Wöchentlich${suffix}`
		case 'monthly':
			return 'Monatlich'
		case 'yearly':
			return `Jährlich${suffix}`
		case 'custom': {
			const [one, many] = UNIT_LABEL[choice.unit]
			return `Alle ${choice.amount} ${choice.amount === 1 ? one : many}${suffix}`
		}
	}
}
