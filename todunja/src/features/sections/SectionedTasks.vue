<script setup lang="ts">
import {computed} from 'vue'
import type {Task} from '@/api/generated'
import {groupBySection, type Section} from '@/domain/sections'
import AddSection from './AddSection.vue'
import SectionBlock from './SectionBlock.vue'
import {useSectionActions} from './useSectionActions'

const props = defineProps<{projectId: number, viewId: number, sections: Section[], tasks: Task[]}>()

const actions = useSectionActions(() => ({projectId: props.projectId, viewId: props.viewId, sections: props.sections, tasks: props.tasks}))

// The done section only appears when completed tasks are shown and it has some.
const groups = computed(() => groupBySection(props.tasks, props.sections, props.viewId)
	.filter(g => !g.section.isDone || g.tasks.length))
</script>

<template>
	<div>
		<SectionBlock
			v-for="g in groups"
			:key="g.section.id"
			:section="g.section"
			:tasks="g.tasks"
			:projectId="projectId"
			:hideHeader="g.section.isDefault"
			:canMoveUp="actions.canMoveSection(g.section, 'up')"
			:canMoveDown="actions.canMoveSection(g.section, 'down')"
			@drop="actions.dropTask"
			@rename="actions.renameSection(g.section, $event)"
			@remove="actions.deleteSection(g.section)"
			@move="actions.moveSection(g.section, $event)"
		/>
		<AddSection @add="actions.addSection" />
	</div>
</template>
