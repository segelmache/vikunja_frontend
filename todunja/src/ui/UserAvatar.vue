<script setup lang="ts">
import {useOwnAvatar} from '@/api/queries/avatar'

defineProps<{name: string, square?: boolean}>()
const {data: src} = useOwnAvatar()
</script>

<template>
	<span
		class="avatar"
		:class="{square}"
		aria-hidden="true"
	>
		<img
			v-if="src"
			:src="src"
			alt=""
		>
		<template v-else>{{ name.charAt(0).toUpperCase() }}</template>
	</span>
</template>

<style scoped>
.avatar { display: grid; place-items: center; width: 1.7rem; height: 1.7rem; flex: none; border-radius: 50%; overflow: hidden; background: var(--accent); color: var(--accent-contrast); font-size: 0.8rem; font-weight: 600; }
.avatar.square { width: 1.3rem; height: 1.3rem; border-radius: 5px; font-size: 0.7rem; }
img { width: 100%; height: 100%; object-fit: cover; }
</style>
