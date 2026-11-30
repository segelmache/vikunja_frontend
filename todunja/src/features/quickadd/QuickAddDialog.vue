<script setup lang="ts">
import {nextTick, useTemplateRef, watch} from 'vue'
import {quickAddOpen} from './state'
import QuickAddForm from './QuickAddForm.vue'

const dialog = useTemplateRef<HTMLDialogElement>('dialog')

watch(quickAddOpen, async open => {
	if (open && !dialog.value?.open) {
		dialog.value?.showModal()
		await nextTick()
	} else if (!open && dialog.value?.open) {
		dialog.value.close()
	}
})
</script>

<template>
	<dialog
		ref="dialog"
		class="dialog"
		aria-label="Neue Aufgabe"
		@close="quickAddOpen = false"
		@click.self="quickAddOpen = false"
	>
		<QuickAddForm
			v-if="quickAddOpen"
			autofocus
			@created="quickAddOpen = false"
			@cancel="quickAddOpen = false"
		/>
	</dialog>
</template>

<style scoped>
.dialog { border: 0; padding: 0; background: transparent; width: min(620px, calc(100% - 2rem)); margin-top: 12vh; color: inherit; }
.dialog::backdrop { background: rgb(0 0 0 / 0.35); }
.dialog > :deep(form) { box-shadow: 0 10px 40px rgb(0 0 0 / 0.25); }
</style>
