<script setup lang="ts">
import type {Project} from '@/api/generated'
import Icon from '@/ui/Icon.vue'
import Sheet from '@/ui/Sheet.vue'
import ProjectShares from './ProjectShares.vue'

defineProps<{open: boolean, project?: Project}>()
const emit = defineEmits<{close: []}>()
</script>

<template>
	<Sheet
		:open="open"
		:label="$t('share.heading')"
		@close="emit('close')"
	>
		<header>
			<h2>{{ $t('share.title', {title: project?.title}) }}</h2>
			<button
				type="button"
				:aria-label="$t('common.close')"
				@click="emit('close')"
			>
				<Icon name="close" />
			</button>
		</header>
		<div class="body">
			<ProjectShares
				v-if="project?.id"
				:projectId="project.id"
			/>
		</div>
	</Sheet>
</template>

<style scoped>
header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.8rem 1rem; border-bottom: 1px solid var(--border); }
h2 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
header button { flex: none; display: grid; padding: 0.3rem; border: 0; border-radius: 8px; background: none; color: var(--text-muted); cursor: pointer; }
header button:hover { background: var(--bg-hover); }
.body { padding: 1rem; overflow-y: auto; }
</style>
