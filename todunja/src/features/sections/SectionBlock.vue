<script setup lang="ts">
import {ref} from 'vue'
import type {Task} from '@/api/generated'
import type {Section} from '@/domain/sections'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import SectionHeader from './SectionHeader.vue'
import SectionList from './SectionList.vue'

defineProps<{
	section: Section
	tasks: Task[]
	projectId: number
	// The default section has no heading in a list (like tasks without a section elsewhere).
	hideHeader?: boolean
	canMoveUp?: boolean
	canMoveDown?: boolean
}>()
const emit = defineEmits<{drop: [taskId: number, sectionId: number], rename: [title: string], remove: [], move: [direction: 'up' | 'down']}>()

const adding = ref(false)
</script>

<template>
	<section class="block">
		<SectionHeader
			v-if="!hideHeader"
			:section="section"
			:count="tasks.length"
			:canMoveUp="canMoveUp"
			:canMoveDown="canMoveDown"
			@rename="emit('rename', $event)"
			@remove="emit('remove')"
			@move="emit('move', $event)"
		/>
		<SectionList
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
			{{ $t('section.addTask') }}
		</button>
	</section>
</template>

<style scoped>
.block { margin-bottom: 1.4rem; }
.add { background: none; border: 0; color: var(--text-muted); cursor: pointer; padding: 0.4rem 0.2rem; font: inherit; }
.add:hover { color: var(--accent); }
</style>
