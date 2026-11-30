// The shared quick-add parser only understands English. This rewrites common German date,
// time and repeat phrases into the English ones it knows. Unicode-aware word boundaries,
// because \b does not treat "ä", "ö" or "ü" as letters.
const WORD = (pattern: string) => new RegExp(`(?<![\\p{L}\\d])(?:${pattern})(?![\\p{L}\\d])`, 'giu')

const WEEKDAYS: Record<string, string> = {
	montag: 'monday', dienstag: 'tuesday', mittwoch: 'wednesday', donnerstag: 'thursday',
	freitag: 'friday', samstag: 'saturday', sonntag: 'sunday',
}
const MONTHS: Record<string, string> = {
	januar: 'january', februar: 'february', märz: 'march', april: 'april', mai: 'may', juni: 'june',
	juli: 'july', august: 'august', september: 'september', oktober: 'october', november: 'november', dezember: 'december',
}
const UNITS: Record<string, string> = {
	tag: 'day', tage: 'days', tagen: 'days', woche: 'week', wochen: 'weeks',
	monat: 'month', monate: 'months', monaten: 'months', jahr: 'year', jahre: 'years', jahren: 'years',
}

const rules: [RegExp, string | ((...m: string[]) => string)][] = [
	// repeats first, so "jeden Montag" is not read as a one-off date
	[WORD('täglich'), 'daily'],
	[WORD('wöchentlich'), 'weekly'],
	[WORD('monatlich'), 'monthly'],
	[WORD('jährlich'), 'yearly'],
	[WORD('jede[nrs]?\\s+(tag|woche|monat|jahr)'), (_m, unit) => `every ${UNITS[unit!.toLowerCase()]}`],
	[WORD('alle\\s+(\\d+)\\s+(tage|wochen|monate|jahre)'), (_m, n, unit) => `every ${n} ${UNITS[unit!.toLowerCase()]}`],
	// "jeden Montag" = next Monday, repeating weekly
	[WORD('jede[nrs]?\\s+(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)'), (_m, day) => `${WEEKDAYS[day!.toLowerCase()]} every week`],
	// relative dates
	[WORD('übermorgen'), 'in 2 days'],
	[WORD('heute'), 'today'],
	[WORD('morgen'), 'tomorrow'],
	[WORD('in\\s+(\\d+)\\s+(tagen|tag|wochen|woche|monaten|monat)'), (_m, n, unit) => `in ${n} ${UNITS[unit!.toLowerCase()]}`],
	[WORD('(?:am\\s+)?(?:dieses|diesem|nächstes|nächsten)\\s+wochenende|am\\s+wochenende|wochenende'), 'this weekend'],
	[WORD('nächste[rn]?\\s+woche'), 'next week'],
	[WORD('nächste[rn]?\\s+monat'), 'next month'],
	[WORD('ende\\s+des\\s+monats|monatsende'), 'end of month'],
	[WORD('(?:am\\s+)?(?:nächste[rn]?\\s+)?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)'), (match, day) =>
		`${/nächste/i.test(match) ? 'next ' : ''}${WEEKDAYS[day!.toLowerCase()]}`],
	// "13. März" -> "13. march"
	[WORD('januar|februar|märz|mai|juni|juli|oktober|dezember'), m => MONTHS[m.toLowerCase()]!],
	// times
	[WORD('(?:um\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*uhr'), (_m, h, min) => `at ${h}:${min ?? '00'}`],
	[WORD('um\\s+(\\d{1,2}:\\d{2})'), (_m, time) => `at ${time}`],
]

export function normalizeGerman(text: string): string {
	return rules.reduce((current, [regex, replacement]) =>
		current.replace(regex, replacement as never), text)
}
