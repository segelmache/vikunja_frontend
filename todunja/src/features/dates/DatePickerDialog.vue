<script setup lang="ts">
import {computed, useTemplateRef, watch} from 'vue'
import {useUpcomingTasks} from '@/api/queries/tasks'
import {countByDay} from '@/domain/grouping'
import DatePicker from './DatePicker.vue'
import type {DatePickerResult} from './types'

const props = defineProps<{
	open: boolean
	due?: string
	repeatAfter?: number
	repeatMode?: number
}>()
const emit = defineEmits<{close: [], apply: [result: DatePickerResult]}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const {data: tasks} = useUpcomingTasks()
const counts = computed(() => countByDay(tasks.value ?? []))

watch(() => props.open, open => {
	if (open && !dialog.value?.open) {
		dialog.value?.showModal()
	} else if (!open && dialog.value?.open) {
		dialog.value.close()
	}
})

function onApply(result: DatePickerResult) {
	emit('apply', result)
	emit('close')
}
</script>

<template>
	<dialog
		ref="dialog"
		class="sheet"
		aria-label="Datum wählen"
		@close="emit('close')"
		@click.self="emit('close')"
	>
		<DatePicker
			v-if="open"
			:due="due"
			:repeatAfter="repeatAfter"
			:repeatMode="repeatMode"
			:counts="counts"
			@apply="onApply"
			@close="emit('close')"
		/>
	</dialog>
</template>

<style scoped>
.sheet { padding: 0; border: 1px solid var(--border); border-radius: 16px; background: var(--bg); color: inherit; width: min(420px, calc(100% - 2rem)); max-height: 88dvh; overflow: hidden; box-shadow: 0 16px 50px rgb(0 0 0 / 0.3); }
.sheet[open] { display: flex; flex-direction: column; }
.sheet::backdrop { background: rgb(0 0 0 / 0.4); }

/* Phone: a bottom sheet. */
@media (max-width: 700px) {
	.sheet { width: 100%; max-width: none; margin: auto 0 0; max-height: 92dvh; border-radius: 18px 18px 0 0; border-bottom: 0; }
}
</style>
