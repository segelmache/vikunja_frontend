<script setup lang="ts">
import Sheet from './Sheet.vue'

defineProps<{open: boolean, title: string, message: string}>()
const emit = defineEmits<{close: [], confirm: []}>()
</script>

<template>
	<Sheet
		:open="open"
		:label="title"
		@close="emit('close')"
	>
		<div class="confirm">
			<h2>{{ title }}</h2>
			<p>{{ message }}</p>
			<div class="actions">
				<button
					type="button"
					@click="emit('close')"
				>
					{{ $t('common.cancel') }}
				</button>
				<button
					type="button"
					class="danger"
					@click="emit('confirm'); emit('close')"
				>
					{{ $t('common.delete') }}
				</button>
			</div>
		</div>
	</Sheet>
</template>

<style scoped>
.confirm { padding: 1.2rem; }
h2 { margin: 0 0 0.5rem; font-size: 1.05rem; overflow-wrap: anywhere; }
p { margin: 0 0 1.2rem; color: var(--text-muted); }
.actions { display: flex; justify-content: flex-end; gap: 0.6rem; }
button { padding: 0.5rem 1rem; border: 0; border-radius: 8px; background: var(--bg-hover); font-weight: 600; cursor: pointer; }
.danger { background: var(--danger); color: #fff; }
</style>
