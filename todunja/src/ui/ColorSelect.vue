<script setup lang="ts">
import {computed, ref} from 'vue'
import {t} from '@/i18n'
import {COLORS, colorName, cssColor} from '@/domain/colors'
import Icon from './Icon.vue'

// Hex without the leading #; empty means no colour.
const model = defineModel<string>({default: ''})
const open = ref(false)

const label = computed(() => {
	const name = colorName(model.value)
	if (name) {
		return t(`color.${name}`)
	}
	return model.value ? t('common.colorHex', {hex: model.value}) : t('common.noColor')
})

function pick(hex: string) {
	model.value = hex
	open.value = false
}
</script>

<template>
	<div
		class="select"
		@keydown.esc="e => { if (open) { e.preventDefault(); e.stopPropagation(); open = false } }"
	>
		<button
			type="button"
			class="current"
			:aria-expanded="open"
			:aria-label="`${$t('common.color')}: ${label}`"
			@click="open = !open"
		>
			<span
				class="dot"
				:style="{background: cssColor(model) ?? 'var(--border)'}"
			/>
			<span class="name">{{ label }}</span>
			<Icon
				name="chevron"
				:class="{open}"
			/>
		</button>
		<!-- In the flow, so a scrolling dialog cannot cut it off. -->
		<ul
			v-if="open"
			class="options"
		>
			<li>
				<button
					type="button"
					:aria-pressed="!model"
					@click="pick('')"
				>
					<span
						class="dot"
						:style="{background: 'var(--border)'}"
					/>{{ $t('common.noColor') }}
				</button>
			</li>
			<li
				v-for="[name, hex] in COLORS"
				:key="hex"
			>
				<button
					type="button"
					:aria-pressed="model === hex"
					@click="pick(hex)"
				>
					<span
						class="dot"
						:style="{background: `#${hex}`}"
					/>{{ $t(`color.${name}`) }}
				</button>
			</li>
		</ul>
	</div>
</template>

<style scoped>
.current { display: flex; align-items: center; gap: 0.7rem; width: 100%; padding: 0.5rem 0.7rem; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); cursor: pointer; text-align: left; }
.name { flex: 1; }
.current :deep(.icon) { width: 1rem; height: 1rem; color: var(--text-muted); transform: rotate(90deg); }
.current :deep(.icon.open) { transform: rotate(-90deg); }
.dot { width: 0.75rem; height: 0.75rem; border-radius: 50%; flex: none; }
.options { list-style: none; margin: 0.3rem 0 0; padding: 0.3rem; border: 1px solid var(--border); border-radius: 8px; max-height: 13rem; overflow-y: auto; }
.options button { display: flex; align-items: center; gap: 0.7rem; width: 100%; padding: 0.35rem 0.5rem; border: 0; border-radius: 6px; background: none; cursor: pointer; text-align: left; }
.options button:hover { background: var(--bg-hover); }
.options button[aria-pressed=true] { background: var(--bg-active); font-weight: 600; }
</style>
