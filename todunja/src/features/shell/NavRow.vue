<script setup lang="ts">
import type {RouteLocationRaw} from 'vue-router'
import MenuButton from '@/ui/MenuButton.vue'
import Icon, {type IconName} from '@/ui/Icon.vue'

// One entry of the sidebar: coloured icon, title and the number of open tasks.
defineProps<{
	to: RouteLocationRaw
	icon: IconName
	iconText?: string
	color?: string | null
	title: string
	count?: number
	// Which icons turn solid while their page is open.
	fillActive?: boolean
	// Shows the "…" button; without it a right click still emits `menu`.
	hasMenu?: boolean
}>()
const emit = defineEmits<{menu: [event: MouseEvent]}>()
</script>

<template>
	<div
		class="navrow"
		@contextmenu="emit('menu', $event)"
	>
		<RouterLink
			v-slot="{href, navigate, isExactActive}"
			:to="to"
			custom
		>
			<a
				:href="href"
				class="row"
				:class="{active: isExactActive}"
				:aria-current="isExactActive ? 'page' : undefined"
				@click="navigate"
			>
				<Icon
					:name="icon"
					:text="iconText"
					:filled="fillActive && isExactActive"
					:style="color ? {color} : undefined"
				/>
				<span class="title">{{ title }}</span>
				<slot />
				<span
					v-if="count"
					class="count"
				>{{ count }}</span>
			</a>
		</RouterLink>
		<div
			v-if="hasMenu || $slots.tools"
			class="tools"
		>
			<MenuButton
				v-if="hasMenu"
				:label="$t('menu.open', {title})"
				@click="emit('menu', $event)"
			/>
			<slot name="tools" />
		</div>
	</div>
</template>

<style scoped>
.row { display: flex; align-items: center; gap: 0.55rem; min-height: 2.1rem; padding: 0.25rem 0.6rem; border-radius: 6px; color: inherit; text-decoration: none; }
.row:hover { background: var(--bg-hover); }
.row.active { background: var(--bg-active); color: var(--accent); }
.row > :deep(.icon) { width: 1.3rem; height: 1.3rem; color: var(--text-muted); }
.row.active > :deep(.icon) { color: inherit; }
.title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.count { font-size: 0.8rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }
/* With a pointer the buttons take the place of the count while hovering. */
.navrow { position: relative; }
.tools { position: absolute; top: 50%; right: 0.25rem; translate: 0 -50%; display: flex; border-radius: 6px; background: var(--bg-hover); opacity: 0; }
.navrow:hover .tools, .tools:focus-within, .tools:has([aria-expanded=true][aria-haspopup]) { opacity: 1; }
@media (hover: none) {
	.navrow { display: flex; align-items: center; border-radius: 6px; }
	.row { flex: 1; min-width: 0; }
	.tools { position: static; translate: none; background: none; opacity: 1; }
}
</style>
