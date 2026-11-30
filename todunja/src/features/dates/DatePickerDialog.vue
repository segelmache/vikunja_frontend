<script setup lang="ts">
import {computed} from 'vue'
import {useUpcomingTasks} from '@/api/queries/tasks'
import {countByDay} from '@/domain/grouping'
import Sheet from '@/ui/Sheet.vue'
import DatePicker from './DatePicker.vue'
import type {DatePickerResult} from './types'

defineProps<{
	open: boolean
	due?: string
	repeatAfter?: number
	repeatMode?: number
}>()
const emit = defineEmits<{close: [], apply: [result: DatePickerResult]}>()

const {data: tasks} = useUpcomingTasks()
const counts = computed(() => countByDay(tasks.value ?? []))

function onApply(result: DatePickerResult) {
	emit('apply', result)
	emit('close')
}
</script>

<template>
	<Sheet
		:open="open"
		:label="$t('picker.title')"
		@close="emit('close')"
	>
		<DatePicker
			:due="due"
			:repeatAfter="repeatAfter"
			:repeatMode="repeatMode"
			:counts="counts"
			@apply="onApply"
			@close="emit('close')"
		/>
	</Sheet>
</template>
