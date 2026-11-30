<script setup lang="ts">
import {nextTick, ref, useTemplateRef} from 'vue'
import type {Section} from '@/domain/sections'

const props = defineProps<{section: Section, count: number, canMoveUp?: boolean, canMoveDown?: boolean}>()
const emit = defineEmits<{rename: [title: string], remove: [], move: [direction: 'up' | 'down']}>()

const menu = ref(false)
const confirming = ref(false)
const editing = ref(false)
const draft = ref('')
const field = useTemplateRef<HTMLInputElement>('field')

async function startRename() {
	menu.value = false
	draft.value = props.section.title
	editing.value = true
	await nextTick()
	field.value?.select()
}

function saveRename() {
	if (editing.value) {
		editing.value = false
		emit('rename', draft.value)
	}
}

function closeMenu() {
	menu.value = false
	confirming.value = false
}
</script>

<template>
	<header class="head">
		<input
			v-if="editing"
			ref="field"
			v-model="draft"
			class="rename"
			:aria-label="$t('section.rename')"
			@keydown.enter.prevent="saveRename"
			@keydown.esc.stop="editing = false"
			@blur="saveRename"
		>
		<h2 v-else>
			{{ section.title }} <span class="count">{{ count }}</span>
		</h2>

		<div class="menu">
			<button
				class="more"
				:aria-label="$t('section.menu')"
				aria-haspopup="menu"
				:aria-expanded="menu"
				@click="menu = !menu; confirming = false"
			>
				⋯
			</button>
			<div
				v-if="menu"
				class="pop"
				role="menu"
				@keydown.esc="closeMenu"
			>
				<template v-if="!confirming">
					<button
						role="menuitem"
						@click="startRename"
					>
						{{ $t('section.renameItem') }}
					</button>
					<button
						v-if="canMoveUp"
						role="menuitem"
						@click="emit('move', 'up'); closeMenu()"
					>
						{{ $t('section.up') }}
					</button>
					<button
						v-if="canMoveDown"
						role="menuitem"
						@click="emit('move', 'down'); closeMenu()"
					>
						{{ $t('section.down') }}
					</button>
					<button
						v-if="!section.isDefault && !section.isDone"
						role="menuitem"
						class="danger"
						@click="confirming = true"
					>
						{{ $t('common.delete') }}
					</button>
				</template>
				<template v-else>
					<p>{{ $t('section.moveTasksNote') }}</p>
					<button
						class="danger"
						@click="emit('remove'); closeMenu()"
					>
						{{ $t('common.deleteConfirm') }}
					</button>
					<button @click="closeMenu">
						{{ $t('common.cancel') }}
					</button>
				</template>
			</div>
			<div
				v-if="menu"
				class="scrim"
				@click="closeMenu"
			/>
		</div>
	</header>
</template>

<style scoped>
.head { display: flex; align-items: center; gap: 0.6rem; border-bottom: 1px solid var(--border); padding-bottom: 0.35rem; margin-bottom: 0.2rem; }
h2 { margin: 0; flex: 1; font-size: 0.95rem; }
.count { margin-left: 0.3rem; font-weight: 400; color: var(--text-muted); font-size: 0.82rem; }
.rename { flex: 1; font: inherit; font-weight: 600; border: 1px solid var(--accent); border-radius: 6px; padding: 0.1rem 0.4rem; background: var(--bg); color: var(--text); }
.menu { position: relative; }
.more { background: none; border: 0; cursor: pointer; color: var(--text-muted); font-size: 1.2rem; line-height: 1; padding: 0.1rem 0.4rem; border-radius: 6px; }
.more:hover { background: var(--bg-hover); }
.pop { position: absolute; right: 0; top: 100%; z-index: 31; min-width: 12rem; display: grid; background: var(--bg); border: 1px solid var(--border); border-radius: 10px; box-shadow: 0 8px 24px rgb(0 0 0 / 0.18); padding: 0.3rem; }
.pop button { text-align: left; background: none; border: 0; padding: 0.45rem 0.6rem; border-radius: 6px; cursor: pointer; font: inherit; color: inherit; }
.pop button:hover { background: var(--bg-hover); }
.pop .danger { color: var(--danger); }
.pop p { margin: 0.2rem 0.6rem 0.4rem; font-size: 0.8rem; color: var(--text-muted); }
.scrim { position: fixed; inset: 0; z-index: 30; }
</style>
