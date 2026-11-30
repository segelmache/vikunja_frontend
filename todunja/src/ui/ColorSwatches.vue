<script setup lang="ts">
const COLORS = ['e8453c', 'f5841f', 'e7b416', '7bc86c', '2ca4a0', '4a90e2', '7b61ff', 'd1478b', '8c8c8c']

// Hex without the leading #; empty means no colour.
const model = defineModel<string>({default: ''})
</script>

<template>
	<div
		class="swatches"
		role="radiogroup"
		:aria-label="$t('common.color')"
	>
		<button
			type="button"
			class="swatch none"
			role="radio"
			:aria-checked="!model"
			:aria-label="$t('common.noColor')"
			@click="model = ''"
		/>
		<button
			v-for="c in COLORS"
			:key="c"
			type="button"
			class="swatch"
			role="radio"
			:aria-checked="model === c"
			:aria-label="$t('common.colorHex', {hex: c})"
			:style="{background: `#${c}`}"
			@click="model = c"
		/>
	</div>
</template>

<style scoped>
.swatches { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.4rem; }
.swatch { width: 1.8rem; height: 1.8rem; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
.swatch[aria-checked=true] { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--text); }
.swatch.none { background: transparent; border: 2px dashed var(--border); }
</style>
