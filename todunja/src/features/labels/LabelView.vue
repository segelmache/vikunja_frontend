<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {useLabels} from '@/api/queries/labels'
import {useLabelTasks} from '@/api/queries/tasks'
import {labelColor} from '@/domain/labels'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const {data: labels} = useLabels()
const {data: tasks, isPending} = useLabelTasks(() => id.value)

const label = computed(() => labels.value?.find(l => l.id === id.value))
const open = computed(() => (tasks.value ?? []).filter(t => !t.done).length)
</script>

<template>
	<section>
		<h1>
			<span
				class="dot"
				:style="{background: label ? labelColor(label) ?? 'var(--text-muted)' : 'var(--text-muted)'}"
			/>
			{{ label?.title ?? '…' }}
		</h1>
		<p
			v-if="tasks"
			class="count"
		>
			{{ open }} {{ open === 1 ? 'Aufgabe' : 'Aufgaben' }}
		</p>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<template v-else>
			<DayGroupedTasks
				:tasks="tasks ?? []"
				showUndated
			/>
			<p
				v-if="!tasks?.length"
				class="muted empty"
			>
				Keine offenen Aufgaben mit diesem Etikett.
			</p>
		</template>
	</section>
</template>

<style scoped>
h1 { display: flex; align-items: center; gap: 0.6rem; margin: 0; font-size: 1.9rem; }
.dot { width: 0.9rem; height: 0.9rem; border-radius: 50%; }
.count { margin: 0 0 1.2rem; color: var(--text-muted); font-size: 0.85rem; }
.muted { color: var(--text-muted); }
.empty { text-align: center; padding: 1.5rem 0; }
</style>
