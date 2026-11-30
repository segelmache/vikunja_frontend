<script setup lang="ts">
import {computed, onMounted, ref, useTemplateRef} from 'vue'
import {monthsFrom, dateHint} from '@/domain/calendar'
import {formatDue, hasTime, NO_DATE, parseDue, quickDate, startOfDay, type QuickDate} from '@/domain/dates'
import {parseDateInput} from '@/domain/dateInput'
import {dayKey, WEEKDAY_INITIALS} from '@/domain/grouping'
import {
	describeRepeat,
	fromRepeatFields,
	NO_REPEAT,
	toRepeatFields,
	type RepeatChoice,
	type RepeatKind,
	type RepeatUnit,
} from '@/domain/recurrence'
import Icon, {type IconName} from '@/ui/Icon.vue'
import type {DatePickerResult} from './types'

const props = defineProps<{
	due?: string
	repeatAfter?: number
	repeatMode?: number
	// Number of tasks per day (key "YYYY-MM-DD"), shown as dots in the calendar.
	counts?: Record<string, number>
}>()
const emit = defineEmits<{apply: [result: DatePickerResult], close: []}>()

const pad = (n: number) => String(n).padStart(2, '0')
const toTime = (d: Date) => hasTime(d) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : ''

const initial = parseDue(props.due)
const today = startOfDay(new Date())

// Everything below is a draft; nothing is saved until the check mark.
const date = ref<Date | null>(initial ? startOfDay(initial) : null)
const time = ref(initial ? toTime(initial) : '')
const repeat = ref<RepeatChoice>(fromRepeatFields(props.repeatAfter, props.repeatMode))
const text = ref('')
const calendar = useTemplateRef<HTMLElement>('calendar')

const REPEAT_KINDS: {kind: RepeatKind, label: string}[] = [
	{kind: 'none', label: 'Keine'},
	{kind: 'daily', label: 'Täglich'},
	{kind: 'weekly', label: 'Wöchentlich'},
	{kind: 'monthly', label: 'Monatlich'},
	{kind: 'yearly', label: 'Jährlich'},
	{kind: 'custom', label: 'Eigener Abstand'},
]

const QUICK: {kind: QuickDate, label: string, icon: IconName, color: string}[] = [
	{kind: 'today', label: 'Heute', icon: 'today', color: '#058527'},
	{kind: 'tomorrow', label: 'Morgen', icon: 'sun', color: '#eb8909'},
	{kind: 'nextWeek', label: 'Nächste Woche', icon: 'nextweek', color: '#7c3aed'},
	{kind: 'weekend', label: 'Nächstes Wochenende', icon: 'weekend', color: '#246fe0'},
]

const months = computed(() => {
	const furthest = date.value ?? today
	const needed = (furthest.getFullYear() - today.getFullYear()) * 12 + furthest.getMonth() - today.getMonth() + 2
	return monthsFrom(today, Math.max(12, needed))
})

// Open the calendar at the selected day (or today) instead of the top of the month.
onMounted(() => {
	const target = calendar.value?.querySelector<HTMLElement>('.day.selected, .day.today')
	if (target && calendar.value) {
		calendar.value.scrollTop = Math.max(0, target.offsetTop - 64)
	}
})

// --- free text --------------------------------------------------------------------------------
const parsed = computed(() => text.value.trim() ? parseDateInput(text.value) : null)
const preview = computed(() => {
	if (!parsed.value) {
		return ''
	}
	if (!parsed.value.complete) {
		return 'Nicht erkannt'
	}
	const parts: string[] = []
	if (parsed.value.date) {
		parts.push(formatDue(parsed.value.date.toISOString())?.text ?? '')
	}
	if (parsed.value.repeat) {
		parts.push(describeRepeat(parsed.value.repeat))
	}
	return parts.join(' · ')
})

function onText() {
	const result = parsed.value
	if (!result?.complete) {
		return
	}
	if (result.date) {
		date.value = startOfDay(result.date)
		time.value = toTime(result.date)
	}
	if (result.repeat) {
		repeat.value = result.repeat
	}
}

// --- apply ------------------------------------------------------------------------------------
function build(day: Date | null, rep: RepeatChoice): DatePickerResult {
	const fields = toRepeatFields(rep)
	// A repeat needs a date to count from.
	const target = day ?? (rep.kind !== 'none' ? today : null)
	if (!target) {
		return {due: NO_DATE, ...fields}
	}
	const [hh, mm] = (time.value || '00:00').split(':').map(Number)
	const due = new Date(target.getFullYear(), target.getMonth(), target.getDate(), hh, mm)
	return {due: due.toISOString(), ...fields}
}

function apply() {
	emit('apply', build(date.value, repeat.value))
}

function pick(kind: QuickDate) {
	date.value = quickDate(kind)
	apply()
}

function clearAll() {
	emit('apply', {due: NO_DATE, ...toRepeatFields(NO_REPEAT)})
}

function setRepeatKind(kind: RepeatKind) {
	repeat.value = {...repeat.value, kind, fromCompletion: kind === 'monthly' ? false : repeat.value.fromCompletion}
}

const isSelected = (d: Date) => date.value !== null && dayKey(date.value) === dayKey(d)
const label = (d: Date) => d.toLocaleDateString('de', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})
const unitLabel = (unit: RepeatUnit) => ({hours: 'Stunden', days: 'Tage', weeks: 'Wochen'})[unit]
</script>

<template>
	<div class="picker">
		<header>
			<button
				type="button"
				class="round"
				aria-label="Schließen"
				@click="emit('close')"
			>
				<Icon name="close" />
			</button>
			<h2>Datum</h2>
			<button
				type="button"
				class="round primary"
				aria-label="Übernehmen"
				@click="apply"
			>
				<Icon name="check" />
			</button>
		</header>

		<div class="scroll">
			<div class="textrow">
				<input
					v-model="text"
					class="text"
					placeholder="Datum eingeben, z. B. morgen 9 Uhr"
					aria-label="Datum eingeben"
					autocomplete="off"
					@input="onText"
					@keydown.enter.prevent="apply"
				>
				<p
					v-if="preview"
					class="preview"
					:class="{bad: parsed && !parsed.complete}"
				>
					{{ preview }}
				</p>
			</div>

			<ul class="quick">
				<li
					v-for="q in QUICK"
					:key="q.kind"
				>
					<button
						type="button"
						@click="pick(q.kind)"
					>
						<Icon
							:name="q.icon"
							:text="q.kind === 'today' ? String(today.getDate()) : undefined"
							:style="{color: q.color}"
						/>
						<span class="name">{{ q.label }}</span>
						<span class="hint">{{ dateHint(quickDate(q.kind)) }}</span>
					</button>
				</li>
				<li>
					<button
						type="button"
						@click="clearAll"
					>
						<Icon name="nodate" />
						<span class="name">Kein Datum</span>
					</button>
				</li>
			</ul>

			<div
				ref="calendar"
				class="calendar"
			>
				<div
					class="weekdays"
					aria-hidden="true"
				>
					<span
						v-for="(d, i) in WEEKDAY_INITIALS"
						:key="i"
					>{{ d }}</span>
				</div>
				<section
					v-for="m in months"
					:key="m.key"
				>
					<h3>{{ m.label }}</h3>
					<div
						v-for="(week, wi) in m.weeks"
						:key="wi"
						class="week"
					>
						<template v-for="(day, di) in week">
							<span
								v-if="!day"
								:key="`b${di}`"
							/>
							<button
								v-else
								:key="di"
								type="button"
								class="day"
								:class="{selected: isSelected(day), today: dayKey(day) === dayKey(today), past: day < today}"
								:aria-label="label(day)"
								:aria-pressed="isSelected(day)"
								@click="date = day"
							>
								<span class="num">{{ day.getDate() }}</span>
								<span
									class="dot"
									:class="{on: counts?.[dayKey(day)]}"
								/>
							</button>
						</template>
					</div>
				</section>
			</div>

			<div class="rows">
				<label class="row">
					<Icon name="clock" />
					<span class="name">Zeit</span>
					<span class="value">
						<input
							v-model="time"
							type="time"
							aria-label="Uhrzeit"
						>
						<button
							v-if="time"
							type="button"
							class="clear"
							aria-label="Zeit entfernen"
							@click.prevent="time = ''"
						>×</button>
					</span>
				</label>

				<label class="row">
					<Icon name="repeat" />
					<span class="name">Wiederholen</span>
					<select
						class="value"
						aria-label="Wiederholen"
						:value="repeat.kind"
						@change="setRepeatKind(($event.target as HTMLSelectElement).value as RepeatKind)"
					>
						<option
							v-for="k in REPEAT_KINDS"
							:key="k.kind"
							:value="k.kind"
						>{{ k.label }}</option>
					</select>
				</label>

				<div
					v-if="repeat.kind === 'custom'"
					class="row custom"
				>
					<span class="name">Alle</span>
					<input
						v-model.number="repeat.amount"
						type="number"
						min="1"
						aria-label="Abstand"
					>
					<select
						v-model="repeat.unit"
						aria-label="Einheit"
					>
						<option
							v-for="u in (['days', 'weeks', 'hours'] as RepeatUnit[])"
							:key="u"
							:value="u"
						>
							{{ unitLabel(u) }}
						</option>
					</select>
				</div>

				<label
					v-if="repeat.kind !== 'none' && repeat.kind !== 'monthly'"
					class="row check"
				>
					<input
						v-model="repeat.fromCompletion"
						type="checkbox"
					>
					<span>Ab Erledigung zählen statt ab dem Fälligkeitstermin</span>
				</label>
				<p
					v-if="repeat.kind === 'monthly'"
					class="note"
				>
					Monatlich wiederholt sich am gleichen Tag des Monats.
				</p>
				<p class="note">
					Vikunja kennt nur feste Abstände, zum Beispiel keine Wiederholung „jeden Werktag“.
				</p>
			</div>
		</div>
	</div>
</template>

<style scoped>
.picker { display: flex; flex-direction: column; min-height: 0; max-height: inherit; }
header { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 0.6rem; padding: 0.8rem 1rem; }
h2 { margin: 0; text-align: center; font-size: 1rem; }
.round { width: 2.4rem; height: 2.4rem; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--border); background: var(--bg); cursor: pointer; padding: 0; color: var(--text); }
.round.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-contrast); }
.round :deep(.icon) { width: 1.2rem; height: 1.2rem; }
.scroll { overflow-y: auto; padding-bottom: 1rem; }
.textrow { padding: 0 1rem 0.6rem; }
.text { width: 100%; border: 0; border-radius: 8px; background: var(--bg-hover); padding: 0.6rem 0.8rem; font-size: 1rem; }
.preview { margin: 0.4rem 0.2rem 0; font-size: 0.85rem; color: #058527; }
.preview.bad { color: var(--text-muted); }
.quick { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--border); }
.quick button, .row { width: 100%; display: flex; align-items: center; gap: 0.9rem; padding: 0.75rem 1rem; background: none; border: 0; border-bottom: 1px solid var(--border); cursor: pointer; font-size: 1rem; text-align: left; color: inherit; }
.quick button:hover { background: var(--bg-hover); }
.name { flex: 1; font-weight: 600; }
.hint, .value { color: var(--text-muted); }
.calendar { position: relative; padding: 0 1rem; max-height: min(17rem, 36dvh); overflow-y: auto; border-bottom: 1px solid var(--border); }
.weekdays, .week { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
.weekdays { position: sticky; top: 0; background: var(--bg); padding: 0.5rem 0 0.2rem; font-size: 0.78rem; color: var(--text-muted); z-index: 1; }
h3 { margin: 0.9rem 0 0.3rem; font-size: 0.95rem; }
.day { display: grid; justify-items: center; gap: 1px; background: none; border: 0; cursor: pointer; padding: 0.15rem 0; color: var(--text); }
.num { width: 2.1rem; height: 2.1rem; display: grid; place-items: center; border-radius: 50%; }
.day.past { color: var(--text-muted); }
.day.today .num { color: var(--accent); font-weight: 700; }
.day.selected .num { background: var(--accent); color: var(--accent-contrast); }
.dot { width: 4px; height: 4px; border-radius: 50%; }
.dot.on { background: var(--text-muted); }
.rows { margin-top: 0.8rem; border-top: 1px solid var(--border); }
.row { cursor: default; }
.row .value { display: flex; align-items: center; gap: 0.3rem; background: none; border: 0; font-size: 1rem; }
.row input[type='time'], .row select, .row input[type='number'] { border: 1px solid var(--border); border-radius: 6px; padding: 0.25rem 0.4rem; background: var(--bg); color: var(--text); font: inherit; }
.row input[type='number'] { width: 4.5rem; }
.row.check { font-size: 0.9rem; gap: 0.6rem; }
.custom { gap: 0.6rem; }
.clear { background: none; border: 0; cursor: pointer; color: var(--text-muted); font-size: 1.2rem; }
.note { margin: 0.5rem 1rem 0; font-size: 0.8rem; color: var(--text-muted); }
</style>
