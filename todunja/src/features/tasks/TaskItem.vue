<script setup lang="ts">
import {currentLocale} from '@/i18n'
import {computed} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import type {Task} from '@/api/generated'
import {isShareView} from '@/api/session'
import {useProjects} from '@/api/queries/projects'
import {cssColor} from '@/domain/colors'
import {formatDue, hasTime, parseDue} from '@/domain/dates'
import {PRIORITY_COLORS, toUiPriority} from '@/domain/priority'
import {snippet} from '@/domain/richtext'
import {subtaskProgress} from '@/domain/subtasks'
import Icon from '@/ui/Icon.vue'
import LabelChip from '@/ui/LabelChip.vue'
import MenuButton from '@/ui/MenuButton.vue'
import {hasItemMenus, openItemMenu} from '@/features/menus/itemMenus'
import {useTaskActions} from './useTaskActions'

const props = withDefaults(defineProps<{task: Task, showProject?: boolean, showDue?: boolean, depth?: number, readonly?: boolean}>(), {
	showProject: true,
	showDue: true,
	depth: 0,
})

// Guests of a share link have no label pages.
const guest = isShareView()

const route = useRoute()
const router = useRouter()
const {setDone} = useTaskActions()
const {data: projects} = useProjects()

// Inside a day section the date is redundant; keep only a time of day.
const due = computed(() => {
	if (props.showDue) {
		return formatDue(props.task.due_date)
	}
	const date = parseDue(props.task.due_date)
	return date && hasTime(date)
		? {text: date.toLocaleTimeString(currentLocale(), {hour: '2-digit', minute: '2-digit'}), bucket: 'later' as const}
		: null
})
const color = computed(() => PRIORITY_COLORS[toUiPriority(props.task.priority)])
const progress = computed(() => subtaskProgress(props.task))
const preview = computed(() => snippet(props.task.description))
const project = computed(() => projects.value?.find(p => p.id === props.task.project_id))
const projectTitle = computed(() => project.value?.title)

function open() {
	void router.push({query: {...route.query, task: String(props.task.id)}})
}
</script>

<template>
	<li
		class="task"
		:data-task-id="task.id"
		:class="{done: task.done, selected: String(task.id) === route.query.task, sub: depth > 0}"
		:style="depth ? {'--depth': depth} : undefined"
		@contextmenu="openItemMenu($event, 'task', task)"
	>
		<button
			class="check"
			role="checkbox"
			:aria-checked="!!task.done"
			:aria-label="task.done ? $t('task.reopen') : $t('task.complete')"
			:style="{'--prio': color}"
			:disabled="readonly"
			@click="setDone(task, !task.done)"
		/>
		<div
			class="body"
			role="button"
			tabindex="0"
			@click="open"
			@keydown.enter="open"
		>
			<span class="title">{{ task.title }}</span>
			<span
				v-if="preview"
				class="preview"
			>{{ preview }}</span>
			<span
				v-if="due || task.labels?.length || progress"
				class="meta"
			>
				<span
					v-if="due"
					class="due"
					:class="due.bucket"
				>{{ due.text }}</span>
				<span
					v-if="progress"
					class="progress"
					:title="$t('task.subtasksDone', {done: progress.done, total: progress.total})"
				><Icon name="subtasks" /> {{ progress.done }}/{{ progress.total }}</span>
				<LabelChip
					v-for="label in task.labels"
					:key="label.id"
					:label="label"
					:link="!guest"
				/>
			</span>
			<span
				v-if="task.comment_count || (showProject && projectTitle)"
				class="foot"
			>
				<span
					v-if="task.comment_count"
					class="comments"
				><Icon name="comment" /> {{ task.comment_count }}</span>
				<span
					v-if="showProject && projectTitle"
					class="project"
				>{{ projectTitle }} <Icon
					name="hash"
					:style="{color: cssColor(project?.hex_color) ?? undefined}"
				/></span>
			</span>
		</div>
		<MenuButton
			v-if="hasItemMenus"
			class="menu"
			:label="$t('menu.open', {title: task.title})"
			@click="openItemMenu($event, 'task', task)"
		/>
	</li>
</template>

<style scoped>
.task { display: flex; gap: 0.7rem; padding: 0.55rem 0.4rem; border-bottom: 1px solid var(--border); align-items: flex-start; }
.task.sub { padding-left: calc(0.4rem + var(--depth) * 1.6rem); }
.task.selected { background: var(--bg-hover); }
.check {
	flex: none; width: 22px; height: 22px; margin-top: 2px; border-radius: 50%; cursor: pointer;
	border: 2px solid var(--prio); background: color-mix(in srgb, var(--prio) 10%, transparent); padding: 0; position: relative;
}
.check:disabled { cursor: default; opacity: 0.6; }
.check:hover:enabled { background: color-mix(in srgb, var(--prio) 30%, transparent); }
.task.done .check { background: var(--prio); }
.task.done .check::after { content: '✓'; position: absolute; inset: 0; color: #fff; font-size: 12px; line-height: 18px; text-align: center; }
.body { flex: 1; min-width: 0; cursor: pointer; display: grid; gap: 0.15rem; }
.menu { flex: none; }
@media (hover: hover) {
	.menu { opacity: 0; }
	.task:hover .menu, .menu:focus-visible, .menu[aria-expanded=true] { opacity: 1; }
}
.title { overflow-wrap: anywhere; }
.task.done .title { text-decoration: line-through; color: var(--text-muted); }
.preview { color: var(--text-muted); font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta, .foot { display: flex; flex-wrap: wrap; gap: 0.5rem; font-size: 0.78rem; color: var(--text-muted); align-items: center; }
.foot { justify-content: space-between; }
.foot :deep(.icon) { width: 0.9rem; height: 0.9rem; vertical-align: -0.15em; }
.project { margin-left: auto; }
.progress :deep(.icon) { width: 0.9rem; height: 0.9rem; vertical-align: -0.15em; }
.due.overdue { color: #d1453b; }
.due.today { color: #058527; }
.due.tomorrow { color: #eb8909; }
</style>
