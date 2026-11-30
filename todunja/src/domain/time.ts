type Day<T extends number = number> = T

export function calculateDayInterval(dateString: string, currentDay = (new Date().getDay())): Day {
	switch (dateString) {
		case 'today':
			return 0
		case 'tomorrow':
			return 1
		case 'nextMonday':
			// Monday is 1, so we calculate the distance to the next 1
			return (currentDay + (8 - currentDay * 2)) % 7
		case 'thisWeekend':
			// Saturday is 6 so we calculate the distance to the next 6
			return (6 - currentDay) % 6
		case 'laterThisWeek':
			if (currentDay === 5 || currentDay === 6 || currentDay === 0) {
				return 0
			}

			return 2
		case 'laterNextWeek':
			return calculateDayInterval('laterThisWeek', currentDay) + 7
		case 'nextWeek':
			return 7
		default:
			return 0
	}
}

export function calculateNearestHours(currentDate: Date = new Date()): number {
	const hours = currentDate.getHours()
	const minutes = currentDate.getMinutes()

	// Helper to check if current time is before a given hour breakpoint
	// Returns true if we're before the hour, or at the hour with 0 minutes
	const isBeforeOrAt = (breakpoint: number): boolean => {
		return hours < breakpoint || (hours === breakpoint && minutes === 0)
	}

	if (isBeforeOrAt(9) || hours > 21) {
		return 9
	}

	if (isBeforeOrAt(12)) {
		return 12
	}

	if (isBeforeOrAt(15)) {
		return 15
	}

	if (isBeforeOrAt(18)) {
		return 18
	}

	if (isBeforeOrAt(21)) {
		return 21
	}

	// After 21:00 with minutes > 0, return 9 for next day
	return 9
}

export function parseUserDefaultTime(defaultDueTime?: string): {hours: number, minutes: number} | null {
	const match = defaultDueTime ? /^(\d{2}):(\d{2})$/.exec(defaultDueTime) : null
	if (!match) {
		return null
	}
	const hours = Number(match[1])
	const minutes = Number(match[2])
	return hours > 23 || minutes > 59 ? null : {hours, minutes}
}

// The user's preferred default due time ("HH:MM"); set from settings once they are loaded.
let defaultDueTime: string | undefined

export function setDefaultDueTime(value: string | undefined): void {
	defaultDueTime = value
}

export function getUserDefaultTimeParts(): {hours: number, minutes: number} | null {
	return parseUserDefaultTime(defaultDueTime)
}

export function getDateWithTime(date: Date): Date {
	const newDate = new Date(date)
	const parts = getUserDefaultTimeParts() ?? {hours: calculateNearestHours(newDate), minutes: 0}
	newDate.setHours(parts.hours, parts.minutes, 0, 0)
	return newDate
}
