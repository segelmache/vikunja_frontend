<script setup lang="ts">
import type {TaskSection} from '@/domain/viewOptions'
import DaySection from '@/features/tasks/DaySection.vue'

defineProps<{sections: TaskSection[], showProject?: boolean}>()
</script>

<template>
	<div>
		<DaySection
			v-for="s in sections"
			:key="s.key"
			:title="s.title"
			:tasks="s.tasks"
			:showProject="showProject"
		/>
	</div>
</template>
