<script setup lang="ts">
import {computed, useTemplateRef, watch} from 'vue'
import {useRoute} from 'vue-router'
import {quickAddOpen} from './state'
import QuickAddForm from './QuickAddForm.vue'
import {useKeyboardInset} from './useKeyboardInset'

// Opened from a project, a new task belongs to that project; elsewhere it goes to the Inbox.
const route = useRoute()
const projectId = computed(() => route.name === 'project' ? Number(route.params.id) || undefined : undefined)

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
useKeyboardInset(dialog)

watch(quickAddOpen, open => {
	if (open && !dialog.value?.open) {
		dialog.value?.showModal()
	} else if (!open && dialog.value?.open) {
		dialog.value.close()
	}
})
</script>

<template>
	<dialog
		ref="dialog"
		class="dialog"
		:aria-label="$t('quick.new')"
		@close="quickAddOpen = false"
		@click.self="quickAddOpen = false"
	>
		<QuickAddForm
			v-if="quickAddOpen"
			autofocus
			:projectId="projectId"
			@created="quickAddOpen = false"
			@cancel="quickAddOpen = false"
		/>
	</dialog>
</template>

<style scoped>
.dialog { border: 0; padding: 0; background: transparent; width: min(620px, calc(100% - 2rem)); margin-top: 12vh; color: inherit; overflow: visible; }
.dialog::backdrop { background: rgb(0 0 0 / 0.35); }
.dialog > :deep(form) { box-shadow: 0 10px 40px rgb(0 0 0 / 0.25); }

/* Phones: a card pinned to the bottom, right above the keyboard. */
@media (max-width: 700px) {
	.dialog { width: 100%; max-width: none; margin: auto 0 var(--kb-inset, 0); }
	.dialog > :deep(form) { border-radius: 18px 18px 0 0; padding-bottom: calc(0.8rem + env(safe-area-inset-bottom)); }
}
</style>
