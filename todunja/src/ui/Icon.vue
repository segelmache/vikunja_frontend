<script setup lang="ts">
import {computed} from 'vue'

export type IconName = 'inbox' | 'today' | 'upcoming' | 'browse' | 'plus' | 'hash' | 'chevron' | 'comment'

const props = defineProps<{name: IconName, text?: string}>()

const PATHS: Record<IconName, string> = {
	inbox: 'M3 13l3-8h12l3 8v6H3z M3 13h5l1 2h6l1-2h5',
	today: 'M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4',
	upcoming: 'M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4',
	browse: 'M5 6h14 M5 12h14 M5 18h9',
	plus: 'M12 5v14 M5 12h14',
	hash: 'M5 9h14 M5 15h14 M10 4L8 20 M16 4l-2 16',
	chevron: 'M9 6l6 6-6 6',
	comment: 'M4 5h16v11H9l-5 4z',
}

const dots = computed(() => props.name === 'upcoming'
	? [[8, 13], [12, 13], [16, 13], [8, 17], [12, 17], [16, 17]]
	: [])
</script>

<template>
	<svg
		class="icon"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.8"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path :d="PATHS[name]" />
		<circle
			v-for="[x, y] in dots"
			:key="`${x}-${y}`"
			:cx="x"
			:cy="y"
			r="0.9"
			fill="currentColor"
		/>
		<text
			v-if="text"
			x="12"
			y="17.5"
			text-anchor="middle"
			font-size="8"
			font-weight="700"
			fill="currentColor"
			stroke="none"
		>{{ text }}</text>
	</svg>
</template>

<style scoped>
.icon { width: 1.5rem; height: 1.5rem; flex: none; }
</style>
