<script setup lang="ts">
import {nextTick, ref, useTemplateRef} from 'vue'
import type {Section} from '@/domain/sections'
import {itemDialog} from '@/features/menus/itemMenus'
import {t} from '@/i18n'
import {menuGroups, openMenu} from '@/ui/contextMenu'
import MenuButton from '@/ui/MenuButton.vue'

const props = defineProps<{section: Section, count: number, canMoveUp?: boolean, canMoveDown?: boolean}>()
const emit = defineEmits<{rename: [title: string], remove: [], move: [direction: 'up' | 'down']}>()

const editing = ref(false)
const draft = ref('')
const field = useTemplateRef<HTMLInputElement>('field')

async function startRename() {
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

function onMenu(event: MouseEvent) {
	const {section, canMoveUp, canMoveDown} = props
	openMenu(event, menuGroups(
		[{label: t('section.renameItem'), icon: 'edit', run: startRename}],
		[
			!!canMoveUp && {label: t('section.up'), icon: 'addAbove', run: () => emit('move', 'up')},
			!!canMoveDown && {label: t('section.down'), icon: 'addBelow', run: () => emit('move', 'down')},
		],
		[!section.isDefault && !section.isDone && {
			label: t('common.delete'),
			icon: 'trash',
			danger: true,
			run: () => itemDialog.value = {
				kind: 'confirm',
				title: t('menu.deleteTitle', {title: section.title}),
				message: t('section.moveTasksNote'),
				run: () => emit('remove'),
			},
		}],
	))
}
</script>

<template>
	<header
		class="head"
		@contextmenu="editing || onMenu($event)"
	>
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

		<MenuButton
			:label="$t('section.menu')"
			@click="onMenu"
		/>
	</header>
</template>

<style scoped>
.head { display: flex; align-items: center; gap: 0.6rem; border-bottom: 1px solid var(--border); padding-bottom: 0.35rem; margin-bottom: 0.2rem; }
h2 { margin: 0; flex: 1; font-size: 0.95rem; }
.count { margin-left: 0.3rem; font-weight: 400; color: var(--text-muted); font-size: 0.82rem; }
.rename { flex: 1; font: inherit; font-weight: 600; border: 1px solid var(--accent); border-radius: 6px; padding: 0.1rem 0.4rem; background: var(--bg); color: var(--text); }
</style>
