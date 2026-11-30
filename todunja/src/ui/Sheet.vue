<script setup lang="ts">
import {useTemplateRef, watch} from 'vue'

const props = defineProps<{open: boolean, label: string}>()
const emit = defineEmits<{close: []}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')

watch(() => props.open, open => {
	if (open && !dialog.value?.open) {
		dialog.value?.showModal()
	} else if (!open && dialog.value?.open) {
		dialog.value.close()
	}
}, {flush: 'post'})
</script>

<template>
	<!-- A centered dialog on larger screens, a bottom sheet on phones. -->
	<dialog
		ref="dialog"
		class="sheet"
		:aria-label="label"
		@close="emit('close')"
		@click.self="emit('close')"
	>
		<slot v-if="open" />
	</dialog>
</template>

<style scoped>
.sheet { padding: 0; border: 1px solid var(--border); border-radius: 16px; background: var(--bg); color: inherit; width: min(420px, calc(100% - 2rem)); max-height: 88dvh; overflow: hidden; box-shadow: 0 16px 50px rgb(0 0 0 / 0.3); }
.sheet[open] { display: flex; flex-direction: column; }
.sheet::backdrop { background: rgb(0 0 0 / 0.4); }

@media (max-width: 700px) {
	.sheet { width: 100%; max-width: none; margin: auto 0 0; max-height: 92dvh; border-radius: 18px 18px 0 0; border-bottom: 0; }
}
</style>
