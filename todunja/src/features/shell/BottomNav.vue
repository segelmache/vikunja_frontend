<script setup lang="ts">
import {quickAddOpen} from '@/features/quickadd/state'
import Icon, {type IconName} from '@/ui/Icon.vue'

const today = String(new Date().getDate())

const ITEMS: {route: string, label: string, icon: IconName, text?: string}[] = [
	{route: 'inbox', label: 'nav.inbox', icon: 'inbox'},
	{route: 'today', label: 'nav.today', icon: 'today', text: today},
	{route: 'upcoming', label: 'nav.upcoming', icon: 'upcoming'},
	{route: 'browse', label: 'nav.browse', icon: 'browse'},
]
</script>

<template>
	<div class="mobile">
		<button
			class="fab"
			:aria-label="$t('nav.addTaskAria')"
			@click="quickAddOpen = true"
		>
			<Icon name="plus" />
		</button>
		<nav
			class="bar"
			:aria-label="$t('nav.main')"
		>
			<RouterLink
				v-for="item in ITEMS"
				:key="item.route"
				:to="{name: item.route}"
				class="entry"
				exactActiveClass="active"
			>
				<Icon
					:name="item.icon"
					:text="item.text"
				/>
				<span>{{ $t(item.label) }}</span>
			</RouterLink>
		</nav>
	</div>
</template>

<style scoped>
.mobile { display: none; }
.bar {
	position: fixed; left: 0.8rem; right: 0.8rem; bottom: calc(0.6rem + env(safe-area-inset-bottom));
	display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.2rem; padding: 0.3rem;
	background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(14px);
	border: 1px solid var(--border); border-radius: 26px; box-shadow: 0 4px 20px rgb(0 0 0 / 0.1); z-index: 20;
}
.entry { display: grid; justify-items: center; gap: 0.1rem; padding: 0.4rem 0; border-radius: 22px; color: var(--text); text-decoration: none; font-size: 0.72rem; }
.entry.active { background: var(--bg-active); font-weight: 600; }
.fab {
	position: fixed; right: 1.1rem; bottom: calc(5.4rem + env(safe-area-inset-bottom)); width: 3.6rem; height: 3.6rem;
	display: grid; place-items: center; border: 0; border-radius: 50%; cursor: pointer; z-index: 20;
	background: var(--accent); color: var(--accent-contrast); box-shadow: 0 6px 18px rgb(0 0 0 / 0.25);
}
.fab :deep(.icon) { width: 1.9rem; height: 1.9rem; }
@media (max-width: 700px) { .mobile { display: block; } }
</style>
