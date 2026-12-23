<script setup lang="ts">
import type {RouteLocationRaw} from 'vue-router'
import {cssColor} from '@/domain/colors'
import MenuButton from '@/ui/MenuButton.vue'
import Icon, {type IconName} from '@/ui/Icon.vue'

defineProps<{to: RouteLocationRaw, icon: IconName, color?: string, title: string, count?: number, editLabel: string}>()
const emit = defineEmits<{edit: [], menu: [event: MouseEvent]}>()
</script>

<template>
	<li
		class="row"
		@contextmenu="emit('menu', $event)"
	>
		<RouterLink :to="to">
			<Icon
				:name="icon"
				:style="{color: cssColor(color) ?? undefined}"
			/>
			<span class="title">{{ title }}</span>
		</RouterLink>
		<button
			:aria-label="`${editLabel}: ${title}`"
			:title="editLabel"
			@click="emit('edit')"
		>
			<Icon name="edit" />
		</button>
		<MenuButton
			:label="$t('menu.open', {title})"
			@click="emit('menu', $event)"
		/>
		<span class="count">{{ count || '' }}</span>
	</li>
</template>

<style scoped>
.row { display: flex; align-items: center; gap: 0.4rem; border-bottom: 1px solid var(--border); }
a { flex: 1; display: flex; align-items: center; gap: 0.7rem; min-width: 0; padding: 0.6rem 0.2rem; color: inherit; text-decoration: none; }
a > :deep(.icon) { width: 1.3rem; height: 1.3rem; color: var(--text-muted); }
.title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.count { min-width: 1.8rem; padding-right: 0.4rem; text-align: right; font-size: 0.82rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }
button { display: grid; padding: 0.3rem; border: 0; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
button:hover { background: var(--bg-hover); color: var(--text); }
button :deep(.icon) { width: 1.1rem; height: 1.1rem; }
@media (hover: hover) {
	button { opacity: 0; }
	.row:hover button, button:focus-visible, button[aria-expanded=true] { opacity: 1; }
	.row:hover { background: var(--bg-sidebar); }
}
</style>
