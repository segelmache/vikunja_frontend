<script setup lang="ts">
import {computed} from 'vue'

export type IconName =
	| 'inbox' | 'today' | 'upcoming' | 'browse' | 'plus' | 'hash' | 'chevron' | 'comment'
	| 'sun' | 'nextweek' | 'weekend' | 'clock' | 'repeat' | 'close' | 'check' | 'nodate' | 'sliders' | 'subtasks' | 'star' | 'edit' | 'search' | 'users'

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
	sun: 'M12 8a4 4 0 100 8 4 4 0 000-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
	nextweek: 'M4 5h16v15H4z M9 12.5h6 M12.5 9.5l3 3-3 3',
	weekend: 'M5 11V8a2 2 0 012-2h10a2 2 0 012 2v3 M3 13a2 2 0 014 0v2h10v-2a2 2 0 014 0v4H3z M6 19v1 M18 19v1',
	clock: 'M12 3a9 9 0 100 18 9 9 0 000-18z M12 7v5l3 2',
	repeat: 'M17 2l3 3-3 3 M20 5H9a5 5 0 00-5 5 M7 22l-3-3 3-3 M4 19h11a5 5 0 005-5',
	close: 'M6 6l12 12 M18 6L6 18',
	check: 'M5 12l5 5 9-10',
	nodate: 'M4 5h16v15H4z M4 9h16 M9.5 12.5l5 5 M14.5 12.5l-5 5',
	search: 'M11 4a7 7 0 100 14 7 7 0 000-14z M16.5 16.5L21 21',
	star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
	edit: 'M4 20h4L19 9l-4-4L4 16z M13 7l4 4',
	subtasks: 'M6 4v10a3 3 0 003 3h9 M6 9h8 M16 14l2 3-2 3',
	users: 'M9 11a3 3 0 100-6 3 3 0 000 6z M3 19a6 6 0 0112 0 M16 6a3 3 0 010 5 M18 19a5 5 0 00-2-4',
	sliders: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 4v6 M9 14v6',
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
