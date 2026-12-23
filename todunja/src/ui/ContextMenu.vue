<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'
import {activeMenu, closeMenu, placeMenu, type MenuAction, type MenuEntry, type MenuFolder} from './contextMenu'
import Icon from './Icon.vue'

// The one context menu of the app: a popup at the pointer, a bottom sheet on phones.
const PHONE = 700

const menu = useTemplateRef<HTMLElement>('menu')
const folder = ref<MenuFolder | null>(null)
const sheet = ref(false)
const position = ref({left: 0, top: 0})
const entries = computed<MenuEntry[]>(() => folder.value?.children ?? activeMenu.value?.entries ?? [])

async function place() {
	await nextTick()
	const open = activeMenu.value
	if (open && menu.value) {
		const {offsetWidth, offsetHeight} = menu.value
		position.value = placeMenu(open.x, open.y, offsetWidth, offsetHeight, window.innerWidth, window.innerHeight)
		menu.value.scrollTop = 0
		menu.value.focus({preventScroll: true})
	}
}

watch(activeMenu, open => {
	folder.value = null
	if (open) {
		sheet.value = window.innerWidth <= PHONE
		void place()
	}
})

function show(next: MenuFolder | null) {
	folder.value = next
	void place()
}

function run(action: MenuAction) {
	closeMenu()
	action.run()
}

function onKey(event: KeyboardEvent) {
	// The shortcuts of the page stay quiet while the menu is open.
	event.stopPropagation()
	const buttons = Array.from(menu.value?.querySelectorAll('button') ?? [])
	const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
	const focus = (index: number) => buttons.at(index % buttons.length)?.focus()
	switch (event.key) {
		case 'ArrowDown':
		case 'ArrowRight':
			focus(current + 1)
			break
		case 'ArrowUp':
		case 'ArrowLeft':
			focus(current < 0 ? -1 : current - 1)
			break
		case 'Home':
			focus(0)
			break
		case 'End':
			focus(-1)
			break
		case 'Escape':
			if (folder.value) {
				show(null)
			} else {
				closeMenu()
			}
			break
		case 'Tab':
			closeMenu()
			break
		default:
			return
	}
	event.preventDefault()
}

const onResize = () => activeMenu.value && closeMenu()
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => {
	window.removeEventListener('resize', onResize)
	activeMenu.value = null
})
</script>

<template>
	<div
		v-if="activeMenu"
		class="layer"
		:class="{sheet}"
		@click.self="closeMenu"
		@contextmenu.self.prevent="closeMenu"
	>
		<div
			ref="menu"
			class="menu"
			role="menu"
			tabindex="-1"
			:style="sheet ? undefined : {left: `${position.left}px`, top: `${position.top}px`}"
			@keydown="onKey"
			@contextmenu.prevent
		>
			<template v-if="folder">
				<button
					class="entry back"
					role="menuitem"
					@click="show(null)"
				>
					<Icon name="chevron" /><span>{{ folder.label }}</span>
				</button>
				<hr>
			</template>
			<template
				v-for="(entry, i) in entries"
				:key="i"
			>
				<hr v-if="entry === 'separator'">
				<div
					v-else-if="'choices' in entry"
					class="choices"
					role="group"
					:aria-label="entry.heading"
				>
					<span class="heading">{{ entry.heading }}</span>
					<button
						v-for="choice in entry.choices"
						:key="choice.label"
						role="menuitem"
						:class="{active: choice.active}"
						:aria-current="choice.active || undefined"
						:aria-label="choice.label"
						:title="choice.label"
						:style="{color: choice.color}"
						@click="run(choice)"
					>
						<Icon
							:name="choice.icon"
							:text="choice.iconText"
						/>
					</button>
				</div>
				<button
					v-else-if="'children' in entry"
					class="entry"
					role="menuitem"
					aria-haspopup="menu"
					@click="show(entry)"
				>
					<Icon
						v-if="entry.icon"
						:name="entry.icon"
					/>
					<span>{{ entry.label }}</span>
					<Icon
						name="chevron"
						class="into"
					/>
				</button>
				<button
					v-else
					class="entry"
					:class="{danger: entry.danger}"
					role="menuitem"
					:style="entry.depth ? {paddingLeft: `${0.7 + entry.depth * 1.1}rem`} : undefined"
					@click="run(entry)"
				>
					<Icon
						v-if="entry.icon"
						:name="entry.icon"
						:style="{color: entry.color}"
					/>
					<span>{{ entry.label }}</span>
				</button>
			</template>
		</div>
	</div>
</template>

<style scoped>
.layer { position: fixed; inset: 0; z-index: 60; }
.menu { position: absolute; min-width: 15rem; max-width: min(20rem, calc(100vw - 16px)); max-height: calc(100dvh - 16px); overflow-y: auto; padding: 0.35rem 0; background: var(--bg); border: 1px solid var(--border); border-radius: 12px; box-shadow: 0 10px 34px rgb(0 0 0 / 0.25); outline: 0; }
hr { margin: 0.35rem 0; border: 0; border-top: 1px solid var(--border); }
.entry { display: flex; align-items: center; gap: 0.75rem; width: 100%; padding: 0.4rem 0.7rem; border: 0; background: none; text-align: left; cursor: pointer; }
.entry span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.entry :deep(.icon) { width: 1.25rem; height: 1.25rem; color: var(--text-muted); }
.entry:hover, .entry:focus-visible { background: var(--bg-hover); outline: 0; }
.entry.danger, .entry.danger :deep(.icon) { color: var(--danger); }
.entry .into, .back :deep(.icon) { width: 1rem; height: 1rem; }
.back { font-weight: 600; }
.back :deep(.icon) { rotate: 180deg; }
.choices { display: flex; flex-wrap: wrap; gap: 0.2rem; padding: 0.2rem 0.6rem; }
.heading { flex-basis: 100%; padding: 0 0.1rem 0.1rem; font-size: 0.8rem; font-weight: 600; color: var(--text-muted); }
.choices button { display: grid; padding: 0.35rem; border: 1px solid transparent; border-radius: 6px; background: none; color: var(--text-muted); cursor: pointer; }
.choices button:hover, .choices button:focus-visible { background: var(--bg-hover); }
.choices button.active { border-color: var(--border); background: var(--bg-hover); }
.choices :deep(.icon) { width: 1.35rem; height: 1.35rem; }

.sheet { background: rgb(0 0 0 / 0.4); }
.sheet .menu { left: 0; right: 0; bottom: 0; max-width: none; max-height: 85dvh; padding-bottom: calc(0.6rem + env(safe-area-inset-bottom)); border-width: 1px 0 0; border-radius: 18px 18px 0 0; }
.sheet .entry { padding-block: 0.7rem; }
.sheet .choices button { padding: 0.6rem; }
</style>
