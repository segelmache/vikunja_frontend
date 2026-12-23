<script setup lang="ts">
import {computed} from 'vue'

export type IconName =
	| 'inbox' | 'today' | 'upcoming' | 'browse' | 'plus' | 'hash' | 'chevron' | 'comment'
	| 'sun' | 'nextweek' | 'weekend' | 'clock' | 'repeat' | 'close' | 'check' | 'nodate' | 'sliders' | 'subtasks' | 'star' | 'edit' | 'search' | 'users'
	| 'grid' | 'drop' | 'tag' | 'addCircle' | 'sidebar' | 'settings' | 'signOut' | 'help' | 'external'
	| 'more' | 'addAbove' | 'addBelow' | 'share' | 'link' | 'duplicate' | 'archive' | 'trash' | 'moveTo' | 'flag'

// `filled` is the solid variant, for the active entry of a navigation (grid, drop, tag).
const props = defineProps<{name: IconName, text?: string, filled?: boolean}>()

const PATHS: Record<IconName, string> = {
	inbox: 'M7 4h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3z M4 14h4.5a3.5 3.5 0 007 0H20',
	today: 'M7 4h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3z M7.5 8h9',
	upcoming: 'M7 4h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3z M7.5 8h9',
	browse: 'M5 6h14 M5 12h14 M5 18h9',
	plus: 'M12 5v14 M5 12h14',
	hash: 'M4.5 9h15.5 M4 15h15.5 M9.5 4L7.5 20 M16.5 4l-2 16',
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
	grid: 'M5.5 4h3A1.5 1.5 0 0110 5.5v3A1.5 1.5 0 018.5 10h-3A1.5 1.5 0 014 8.5v-3A1.5 1.5 0 015.5 4z M15.5 4h3A1.5 1.5 0 0120 5.5v3a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 0114 8.5v-3A1.5 1.5 0 0115.5 4z M5.5 14h3a1.5 1.5 0 011.5 1.5v3A1.5 1.5 0 018.5 20h-3A1.5 1.5 0 014 18.5v-3A1.5 1.5 0 015.5 14z M15.5 14h3a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5h-3a1.5 1.5 0 01-1.5-1.5v-3a1.5 1.5 0 011.5-1.5z',
	drop: 'M12 3c3.5 3.8 6 7.3 6 11a6 6 0 01-12 0c0-3.7 2.5-7.2 6-11z',
	tag: 'M12.8 4.5H18a1.5 1.5 0 011.5 1.5v5.2a2 2 0 01-.6 1.4l-6.6 6.6a2 2 0 01-2.8 0l-4.7-4.7a2 2 0 010-2.8l6.6-6.6a2 2 0 011.4-.6z',
	addCircle: 'M12 7.5v9 M7.5 12h9',
	sidebar: 'M7 4.5h10a3 3 0 013 3v9a3 3 0 01-3 3H7a3 3 0 01-3-3v-9a3 3 0 013-3z M9.5 4.5v15',
	settings: 'M12 9a3 3 0 100 6 3 3 0 000-6z M10.3 3.5h3.4l.5 2.5 1.7 1 2.4-.9 1.7 3-1.9 1.6v2.6l1.9 1.6-1.7 3-2.4-.9-1.7 1-.5 2.5h-3.4l-.5-2.5-1.7-1-2.4.9-1.7-3 1.9-1.6v-2.6L4 9.1l1.7-3 2.4.9 1.7-1z',
	signOut: 'M10 4.5H7a2.5 2.5 0 00-2.5 2.5v10A2.5 2.5 0 007 19.5h3 M15 8l4 4-4 4 M19 12H9.5',
	help: 'M12 3a9 9 0 100 18 9 9 0 000-18z M9.7 9.6a2.4 2.4 0 114 1.9c-.9.7-1.7 1.2-1.7 2.2 M12 16.6v.1',
	external: 'M14 4h6v6 M20 4l-9 9 M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4',
	more: '',
	addAbove: 'M8 20V5 M4 9l4-4 4 4 M17 13v7 M13.5 16.5h7',
	addBelow: 'M8 4v15 M4 15l4 4 4-4 M17 4v7 M13.5 7.5h7',
	share: 'M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z M3.5 20a6.5 6.5 0 0110-5.5 M18 14v6 M15 17h6',
	link: 'M10 14a4 4 0 005.7 0l3-3A4 4 0 0013 5.3l-1.2 1.2 M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1.2-1.2',
	duplicate: 'M10.5 9h7a2 2 0 012 2v7a2 2 0 01-2 2h-7a2 2 0 01-2-2v-7a2 2 0 012-2z M5.5 15.5a1.5 1.5 0 01-1-1.5V6a2 2 0 012-2h8a1.5 1.5 0 011.5 1',
	archive: 'M4.5 4.5h15a.5.5 0 01.5.5v3.5H4V5a.5.5 0 01.5-.5z M5 8.5V18a2 2 0 002 2h10a2 2 0 002-2V8.5 M10 12.5h4',
	trash: 'M4 6.5h16 M9 6.5V5a1 1 0 011-1h4a1 1 0 011 1v1.5 M6 6.5l.8 11.7a2 2 0 002 1.8h6.4a2 2 0 002-1.8L18 6.5 M10 10.5v5.5 M14 10.5v5.5',
	moveTo: 'M11 5H6.5A2.5 2.5 0 004 7.5v9A2.5 2.5 0 006.5 19H11 M9 12h11 M16 8l4 4-4 4',
	flag: 'M5.5 21V4.5 M5.5 5c4-2.5 7 2.5 13 0v9c-6 2.5-9-2.5-13 0',
	sliders: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 4v6 M9 14v6',
}

const dots = computed(() => {
	if (props.name === 'upcoming') {
		return [[8, 12], [12, 12], [16, 12], [8, 16], [12, 16], [16, 16]]
	}
	if (props.name === 'more') {
		return [[5.5, 12], [12, 12], [18.5, 12]]
	}
	return props.name === 'tag' && !props.filled ? [[15.7, 8.3]] : []
})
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
		<circle
			v-if="name === 'addCircle'"
			cx="12"
			cy="12"
			r="10"
			fill="currentColor"
			stroke="none"
		/>
		<path
			:d="PATHS[name]"
			:fill="filled ? 'currentColor' : undefined"
			:class="{knockout: name === 'addCircle'}"
		/>
		<circle
			v-for="[x, y] in dots"
			:key="`${x}-${y}`"
			:cx="x"
			:cy="y"
			:r="name === 'more' ? 1.1 : 0.9"
			fill="currentColor"
		/>
		<text
			v-if="text"
			x="12"
			y="17"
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
.knockout { stroke: var(--bg); }
</style>
