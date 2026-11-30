<script setup lang="ts">
import {computed} from 'vue'
import type {Task} from '@/api/generated'
import {groupBySection, type Section} from '@/domain/sections'
import AddSection from './AddSection.vue'
import BoardColumn from './BoardColumn.vue'
import {useSectionActions} from './useSectionActions'

const props = defineProps<{
	projectId: number
	viewId: number
	sections: Section[]
	tasks: Task[]
	showCompleted: boolean
}>()

const actions = useSectionActions(() => ({projectId: props.projectId, viewId: props.viewId, sections: props.sections, tasks: props.tasks}))

// Like in lists, finishing a task is done with its checkbox; the done column only shows up on request.
const columns = computed(() => groupBySection(props.tasks, props.sections, props.viewId)
	.filter(g => !g.section.isDone || props.showCompleted))
</script>

<template>
	<div class="board">
		<BoardColumn
			v-for="g in columns"
			:key="g.section.id"
			:section="g.section"
			:tasks="g.tasks"
			:projectId="projectId"
			@drop="actions.dropTask"
			@rename="actions.renameSection(g.section, $event)"
			@remove="actions.deleteSection(g.section)"
		/>
		<div class="newcol">
			<AddSection @add="actions.addSection" />
		</div>
	</div>
</template>

<style scoped>
.board { display: flex; align-items: flex-start; gap: 1rem; overflow-x: auto; padding-bottom: 6rem; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
.newcol { flex: none; width: 240px; }
@media (max-width: 700px) {
	.board { margin-inline: -1rem; padding-inline: 1rem; scroll-padding-inline: 1rem; }
}
</style>
