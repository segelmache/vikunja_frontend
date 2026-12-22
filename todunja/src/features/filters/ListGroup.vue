<script setup lang="ts">
import {ref} from 'vue'
import Icon from '@/ui/Icon.vue'

defineProps<{title: string, addLabel: string}>()
const emit = defineEmits<{add: []}>()
const open = ref(true)
</script>

<template>
	<section class="group">
		<header>
			<button
				class="fold"
				:class="{open}"
				:aria-expanded="open"
				:aria-label="title"
				@click="open = !open"
			>
				<Icon name="chevron" />
			</button>
			<slot name="lead" />
			<h2>{{ title }}</h2>
			<button
				:aria-label="addLabel"
				:title="addLabel"
				@click="emit('add')"
			>
				<Icon name="plus" />
			</button>
		</header>
		<ul v-if="open">
			<slot />
		</ul>
	</section>
</template>

<style scoped>
.group { margin-bottom: 2.4rem; }
header { position: relative; display: flex; align-items: center; gap: 0.6rem; padding-bottom: 0.4rem; border-bottom: 1px solid var(--border); }
h2 { flex: 1; margin: 0; font-size: 1rem; }
button { display: grid; padding: 0.25rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
button:hover { background: var(--bg-hover); color: var(--text); }
button :deep(.icon) { width: 1.1rem; height: 1.1rem; }
.fold { position: absolute; left: -1.9rem; }
.fold :deep(.icon) { transition: rotate 0.15s; }
.fold.open :deep(.icon) { rotate: 90deg; }
ul { list-style: none; margin: 0; padding: 0; }
@media (max-width: 1099px) { .fold { position: static; margin-left: -0.3rem; } }
</style>
