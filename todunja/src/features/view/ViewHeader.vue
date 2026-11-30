<script setup lang="ts">
import {ref} from 'vue'
import {useViewOptions} from '@/api/queries/viewOptions'
import Icon from '@/ui/Icon.vue'
import ViewOptionsDialog from './ViewOptionsDialog.vue'

const props = defineProps<{title: string, viewKey: string, count?: number, hasSections?: boolean}>()

const open = ref(false)
const {customized} = useViewOptions(() => props.viewKey)
</script>

<template>
	<header class="view">
		<div class="titles">
			<h1><slot name="lead" />{{ title }}</h1>
			<p
				v-if="count !== undefined"
				class="count"
			>
				{{ $t('common.taskCount', {count}, count) }}
			</p>
		</div>
		<slot name="actions" />
		<button
			class="options"
			:class="{customized}"
			:aria-label="$t('options.title')"
			:title="$t('options.title')"
			@click="open = true"
		>
			<Icon name="sliders" />
		</button>
		<ViewOptionsDialog
			:open="open"
			:viewKey="viewKey"
			:hasSections="hasSections"
			@close="open = false"
		/>
	</header>
</template>

<style scoped>
.view { display: flex; align-items: flex-start; gap: 0.2rem; margin-bottom: 1.2rem; }
h1 { display: flex; align-items: center; gap: 0.6rem; margin: 0; font-size: 1.9rem; }
.titles { flex: 1; margin-right: 0.8rem; }
.count { margin: 0; color: var(--text-muted); font-size: 0.85rem; }
.options { position: relative; background: none; border: 0; cursor: pointer; color: var(--text-muted); padding: 0.4rem; border-radius: 8px; margin-top: 0.3rem; }
.options:hover { background: var(--bg-hover); color: var(--text); }
.options.customized::after { content: ''; position: absolute; top: 0.25rem; right: 0.25rem; width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--accent); }
</style>
