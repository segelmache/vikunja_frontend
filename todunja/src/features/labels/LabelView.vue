<script setup lang="ts">
import {computed, ref} from 'vue'
import {useRoute} from 'vue-router'
import {useLabels} from '@/api/queries/labels'
import {useLabelTasks} from '@/api/queries/tasks'
import {labelColor} from '@/domain/labels'
import DayGroupedTasks from '@/features/tasks/DayGroupedTasks.vue'
import TaskList from '@/features/tasks/TaskList.vue'
import TaskSections from '@/features/view/TaskSections.vue'
import {useViewOptions} from '@/api/queries/viewOptions'
import {useTaskView} from '@/features/view/useTaskView'
import ViewHeader from '@/features/view/ViewHeader.vue'
import Icon from '@/ui/Icon.vue'
import LabelDialog from './LabelDialog.vue'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const viewKey = computed(() => `label:${id.value}`)
const {data: labels} = useLabels()

const {options} = useViewOptions(() => viewKey.value)
const {data: tasks, isPending} = useLabelTasks(() => id.value, () => options.value.showCompleted)
const {visible, sections, openCount, sorter} = useTaskView(() => tasks.value, options)

const editing = ref(false)
const label = computed(() => labels.value?.find(l => l.id === id.value))
</script>

<template>
	<section>
		<ViewHeader
			:title="label?.title ?? '…'"
			:viewKey="viewKey"
			:count="tasks ? openCount : undefined"
		>
			<template
				v-if="label"
				#actions
			>
				<button
					class="act"
					aria-label="Etikett bearbeiten"
					title="Etikett bearbeiten"
					@click="editing = true"
				>
					<Icon name="edit" />
				</button>
				<LabelDialog
					:open="editing"
					:label="label"
					@close="editing = false"
				/>
			</template>
			<template #lead>
				<span
					class="dot"
					:style="{background: label ? labelColor(label) ?? 'var(--text-muted)' : 'var(--text-muted)'}"
				/>
			</template>
		</ViewHeader>
		<p
			v-if="isPending"
			class="muted"
		>
			Lädt …
		</p>
		<template v-else>
			<DayGroupedTasks
				v-if="options.groupBy === 'date'"
				:tasks="visible"
				:sorter="sorter"
				showUndated
			/>
			<template v-else>
				<TaskList
					v-if="options.groupBy === 'none'"
					:tasks="visible"
				/>
				<TaskSections
					v-else
					:sections="sections"
					:showProject="options.groupBy !== 'project'"
				/>
			</template>
			<p
				v-if="!visible.length"
				class="muted empty"
			>
				Keine passenden Aufgaben mit diesem Etikett.
			</p>
		</template>
	</section>
</template>

<style scoped>
.act { background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.4rem; border-radius: 8px; margin-top: 0.3rem; display: grid; }
.act:hover { background: var(--bg-hover); color: var(--text); }
.dot { width: 0.9rem; height: 0.9rem; border-radius: 50%; flex: none; }
.muted { color: var(--text-muted); }
.empty { text-align: center; padding: 1.5rem 0; }
</style>
