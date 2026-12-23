const TEXTS = {
	de: {
		reminder: 'Erinnerung',
		due: when => `Fällig ${when}`,
		overdueOne: 'Überfällig',
		overdueMany: n => `${n} überfällige Aufgaben`,
		more: n => `und ${n} weitere`,
		testTitle: 'Benachrichtigungen funktionieren',
		testBody: 'So meldet sich Todonja auf diesem Gerät.',
	},
	en: {
		reminder: 'Reminder',
		due: when => `Due ${when}`,
		overdueOne: 'Overdue',
		overdueMany: n => `${n} overdue tasks`,
		more: n => `and ${n} more`,
		testTitle: 'Notifications work',
		testBody: 'This is how Todonja reaches you on this device.',
	},
}

const LISTED_TASKS = 3

const shorten = text => text.length > 150 ? `${text.slice(0, 149)}…` : text

// Vikunja sends year 1 for "no date". Todunja stores dates without a time as 00:00 local time.
function formatDue(iso, {locale, timeZone}) {
	const date = new Date(iso ?? NaN)
	if (Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1) {
		return null
	}
	const time = new Intl.DateTimeFormat('en-GB', {timeZone, hour: '2-digit', minute: '2-digit'}).format(date)
	return new Intl.DateTimeFormat(locale, {
		timeZone, weekday: 'short', day: 'numeric', month: 'short',
		...(time === '00:00' ? {} : {hour: '2-digit', minute: '2-digit'}),
	}).format(date)
}

function reminder({task, project}, device) {
	const texts = TEXTS[device.locale]
	const due = formatDue(task.due_date, device)
	return {
		title: shorten(task.title),
		body: [due ? texts.due(due) : texts.reminder, project?.title].filter(Boolean).map(shorten).join(' · '),
		url: `/today?task=${task.id}`,
		tag: `task-${task.id}`,
	}
}

function overdue({tasks, projects}, device) {
	const texts = TEXTS[device.locale]
	if (tasks.length === 1) {
		const [task] = tasks
		return {
			title: shorten(task.title),
			body: [texts.overdueOne, projects?.[task.project_id]?.title].filter(Boolean).map(shorten).join(' · '),
			url: `/today?task=${task.id}`,
			tag: 'overdue',
		}
	}
	const lines = tasks.slice(0, LISTED_TASKS).map(task => shorten(task.title))
	if (tasks.length > LISTED_TASKS) {
		lines.push(texts.more(tasks.length - LISTED_TASKS))
	}
	return {title: texts.overdueMany(tasks.length), body: lines.join('\n'), url: '/today', tag: 'overdue'}
}

// The notification for one Vikunja event on one device, or null when that device should stay quiet.
export function messageFor(event, device) {
	const data = event.data ?? {}
	if (event.event_name === 'task.reminder.fired' && data.task) {
		return reminder(data, device)
	}
	if (event.event_name === 'tasks.overdue' && data.tasks?.length && device.overdue) {
		return overdue(data, device)
	}
	return null
}

export function testMessage({locale}) {
	const texts = TEXTS[locale]
	return {title: texts.testTitle, body: texts.testBody, url: '/', tag: 'test'}
}
