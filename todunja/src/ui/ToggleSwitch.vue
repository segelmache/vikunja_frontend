<script setup lang="ts">
defineProps<{label: string}>()
const model = defineModel<boolean>({default: false})
</script>

<template>
	<label class="toggle">
		<input
			v-model="model"
			type="checkbox"
			role="switch"
		>
		<span>{{ label }}</span>
	</label>
</template>

<style scoped>
.toggle { display: inline-flex; align-items: center; gap: 0.6rem; cursor: pointer; }
input { appearance: none; width: 2.1rem; height: 1.2rem; margin: 0; border-radius: 999px; background: #a8a8a8; position: relative; cursor: pointer; transition: background 0.15s; flex: none; }
input::after { content: ''; position: absolute; top: 0.15rem; left: 0.15rem; width: 0.9rem; height: 0.9rem; border-radius: 50%; background: #fff; transition: transform 0.15s; }
input:checked { background: #058527; }
input:checked::after { transform: translateX(0.9rem); }
</style>
