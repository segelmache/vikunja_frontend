<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Task, TaskReminder} from '@/api/generated'
import {parseDue} from '@/domain/dates'
import {describeReminder, presetLabel, RELATIVE_PRESETS, withoutReminder, withReminder} from '@/domain/reminders'

const props = defineProps<{task: Task}>()
const emit = defineEmits<{change: [reminders: TaskReminder[]]}>()

const when = ref('')
const reminders = computed(() => props.task.reminders ?? [])
const hasDue = computed(() => !!parseDue(props.task.due_date))

function addRelative(seconds: number) {
	emit('change', withReminder(reminders.value, {relative_to: 'due_date', relative_period: seconds}))
}

function addAbsolute() {
	const date = new Date(when.value)
	if (when.value && !Number.isNaN(date.getTime())) {
		emit('change', withReminder(reminders.value, {reminder: date.toISOString()}))
		when.value = ''
	}
}
</script>

<template>
	<section>
		<h3>{{ $t('reminder.heading') }}</h3>
		<ul
			v-if="reminders.length"
			class="list"
		>
			<li
				v-for="(r, i) in reminders"
				:key="i"
			>
				<span>{{ describeReminder(r) }}</span>
				<button
					:aria-label="$t('reminder.remove')"
					@click="emit('change', withoutReminder(reminders, r))"
				>
					✕
				</button>
			</li>
		</ul>
		<div
			v-if="hasDue"
			class="presets"
		>
			<button
				v-for="p in RELATIVE_PRESETS"
				:key="p.seconds"
				@click="addRelative(p.seconds)"
			>
				+ {{ presetLabel(p.key) }}
			</button>
		</div>
		<form @submit.prevent="addAbsolute">
			<label class="at">
				<span>{{ $t('reminder.at') }}</span>
				<input
					v-model="when"
					type="datetime-local"
					:aria-label="$t('reminder.at')"
					@change="addAbsolute"
				>
			</label>
		</form>
	</section>
</template>

<style scoped>
h3 { margin: 0 0 0.4rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.list { list-style: none; margin: 0 0 0.5rem; padding: 0; }
.list li { display: flex; justify-content: space-between; align-items: center; padding: 0.3rem 0; border-bottom: 1px solid var(--border); }
.list button { background: none; border: 0; cursor: pointer; color: var(--text-muted); opacity: 0.6; }
.presets { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.5rem; }
.presets button { background: none; border: 1px solid var(--border); border-radius: 999px; padding: 0.15rem 0.7rem; cursor: pointer; font: inherit; font-size: 0.8rem; color: var(--text-muted); }
.presets button:hover { color: var(--accent); border-color: var(--accent); }
label.at { display: grid; gap: 0.25rem; }
label.at span { font-size: 0.8rem; color: var(--text-muted); }
input { border: 1px solid var(--border); border-radius: 6px; padding: 0.4rem 0.5rem; background: var(--bg); color: var(--text); font: inherit; width: 100%; }
</style>
