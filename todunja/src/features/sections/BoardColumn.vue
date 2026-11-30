<script setup lang="ts">
import {ref} from 'vue'
import type {Task} from '@/api/generated'
import type {Section} from '@/domain/sections'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import SectionHeader from './SectionHeader.vue'
import SectionList from './SectionList.vue'

defineProps<{section: Section, tasks: Task[], projectId: number}>()
const emit = defineEmits<{drop: [taskId: number, sectionId: number], rename: [title: string], remove: []}>()

const adding = ref(false)
</script>

<template>
	<section class="column">
		<SectionHeader
			:section="section"
			:count="tasks.length"
			@rename="emit('rename', $event)"
			@remove="emit('remove')"
		/>
		<SectionList
			class="cards"
			flat
			:sectionId="section.id"
			:tasks="tasks"
			@drop="(taskId, sectionId) => emit('drop', taskId, sectionId)"
		/>
		<QuickAddForm
			v-if="adding"
			autofocus
			:projectId="projectId"
			:bucketId="section.id"
			@cancel="adding = false"
		/>
		<button
			v-else-if="!section.isDone"
			class="add"
			@click="adding = true"
		>
			{{ $t('section.addTaskShort') }}
		</button>
	</section>
</template>

<style scoped>
.column { flex: none; width: 290px; scroll-snap-align: start; background: var(--bg-sidebar); border: 1px solid var(--border); border-radius: 12px; padding: 0.7rem; }
.column :deep(.head) { border-bottom: 0; }
/* Each task is a card. */
.cards :deep(.task) { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; margin-bottom: 0.5rem; padding: 0.6rem; box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
.cards :deep(.task.selected) { border-color: var(--accent); }
.add { width: 100%; text-align: left; background: none; border: 0; color: var(--text-muted); cursor: pointer; padding: 0.4rem 0.2rem; font: inherit; }
.add:hover { color: var(--accent); }
@media (max-width: 700px) {
	.column { width: 82vw; }
}
</style>
