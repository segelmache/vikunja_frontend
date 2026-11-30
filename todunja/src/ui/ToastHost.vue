<script setup lang="ts">
import {dismissToast, toasts} from './toast'
</script>

<template>
	<div
		class="toasts"
		role="status"
		aria-live="polite"
	>
		<div
			v-for="t in toasts"
			:key="t.id"
			class="toast"
			:class="t.kind"
		>
			<span>{{ t.message }}</span>
			<button
				v-if="t.action"
				class="action"
				@click="t.action.run(); dismissToast(t.id)"
			>
				{{ t.action.label }}
			</button>
		</div>
	</div>
</template>

<style scoped>
.toasts { position: fixed; left: 50%; bottom: 1.2rem; transform: translateX(-50%); display: grid; gap: 0.5rem; z-index: 100; width: max-content; max-width: calc(100% - 2rem); }
.toast { display: flex; gap: 1rem; align-items: center; background: #26231f; color: #fff; padding: 0.6rem 1rem; border-radius: 8px; box-shadow: 0 4px 16px rgb(0 0 0 / 0.3); }
.toast.error { background: var(--danger); }
.action { background: none; border: 0; color: #ffb4a9; font-weight: 600; cursor: pointer; }
</style>
