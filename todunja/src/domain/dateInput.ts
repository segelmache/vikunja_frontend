import {getRepeats} from './quickAdd/repeatParser'
import {parseDate} from './quickAdd/dateParser'
import {normalizeGerman} from './germanDates'
import {fromRepeatFields, type RepeatChoice} from './recurrence'
import {repeatToVikunja} from './quickAdd/resolve'

export interface DateInput {
	date: Date | null
	repeat: RepeatChoice | null
	// True when the whole input was understood, with nothing left over.
	complete: boolean
}

// Free text for the date picker: "nächsten Freitag 9 Uhr", "jeden Montag", "in 3 Tagen".
export function parseDateInput(text: string, now: Date = new Date()): DateInput {
	const normalized = normalizeGerman(text.trim())
	if (!normalized) {
		return {date: null, repeat: null, complete: false}
	}
	const {textWithoutMatched, repeats} = getRepeats(normalized)
	// The shared parser mutates the date it is given, so hand it a copy.
	const {newText, date} = parseDate(textWithoutMatched, new Date(now))
	const fields = repeats ? repeatToVikunja(repeats) : null
	return {
		date,
		repeat: fields ? fromRepeatFields(fields.repeat_after, fields.repeat_mode) : null,
		complete: (date !== null || repeats !== null) && newText.trim() === '',
	}
}
