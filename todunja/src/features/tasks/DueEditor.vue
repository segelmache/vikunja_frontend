<script setup lang="ts">
import {computed} from 'vue'
import {hasTime, NO_DATE, parseDue, quickDate, type QuickDate} from '@/domain/dates'

const props = defineProps<{modelValue: string | undefined}>()
const emit = defineEmits<{'update:modelValue': [value: string]}>()

const current = computed(() => parseDue(props.modelValue))
const pad = (n: number) => String(n).padStart(2, '0')
const dateValue = computed(() => {
	const d = current.value
	return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : ''
})
const timeValue = computed(() => {
	const d = current.value
	// Midnight means all-day: show an empty time field.
	return d && hasTime(d) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : ''
})

const PICKS: {kind: QuickDate, label: string}[] = [
	{kind: 'today', label: 'Heute'},
	{kind: 'tomorrow', label: 'Morgen'},
	{kind: 'weekend', label: 'Wochenende'},
	{kind: 'nextWeek', label: 'Nächste Woche'},
]

function pick(kind: QuickDate) {
	emit('update:modelValue', quickDate(kind).toISOString())
}

function onDate(value: string) {
	if (!value) {
		emit('update:modelValue', NO_DATE)
		return
	}
	const [y, m, d] = value.split('-').map(Number)
	const [hh, mm] = (timeValue.value || '00:00').split(':').map(Number)
	emit('update:modelValue', new Date(y!, m! - 1, d, hh, mm).toISOString())
}

function onTime(value: string) {
	if (!current.value) {
		return
	}
	const [hh, mm] = (value || '00:00').split(':').map(Number)
	const d = new Date(current.value)
	d.setHours(hh!, mm!, 0, 0)
	emit('update:modelValue', d.toISOString())
}
</script>

<template>
	<div class="due">
		<div class="picks">
			<button
				v-for="p in PICKS"
				:key="p.kind"
				type="button"
				class="pick"
				@click="pick(p.kind)"
			>
				{{ p.label }}
			</button>
			<button
				type="button"
				class="pick"
				:disabled="!current"
				@click="emit('update:modelValue', NO_DATE)"
			>
				Kein Datum
			</button>
		</div>
		<div class="inputs">
			<input
				type="date"
				:value="dateValue"
				aria-label="Datum"
				@change="onDate(($event.target as HTMLInputElement).value)"
			>
			<input
				type="time"
				:value="timeValue"
				:disabled="!current"
				aria-label="Uhrzeit"
				@change="onTime(($event.target as HTMLInputElement).value)"
			>
		</div>
	</div>
</template>

<style scoped>
.due { display: grid; gap: 0.5rem; }
.picks { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.pick { border: 1px solid var(--border); background: var(--bg); border-radius: 999px; padding: 0.15rem 0.7rem; cursor: pointer; font-size: 0.82rem; }
.pick:hover:not(:disabled) { background: var(--bg-hover); }
.pick:disabled { opacity: 0.5; cursor: default; }
.inputs { display: flex; gap: 0.5rem; }
input { border: 1px solid var(--border); border-radius: 6px; padding: 0.3rem 0.5rem; background: var(--bg); }
</style>
