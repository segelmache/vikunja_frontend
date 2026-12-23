<script setup lang="ts">
import {computed, ref, watchEffect} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useQuery} from '@tanstack/vue-query'
import {projectsRead} from '@/api/generated'
import {getLinkShare} from '@/api/session'
import {useProjectTasks} from '@/api/queries/tasks'
import {cssColor, textOn} from '@/domain/colors'
import TaskDetail from '@/features/tasks/TaskDetail.vue'
import TaskList from '@/features/tasks/TaskList.vue'
import AppLogo from '@/ui/AppLogo.vue'
import GuestAdd from './GuestAdd.vue'

// What a visitor with a share link sees: the one shared project in its own colour, no account, no sidebar.
const route = useRoute()
const router = useRouter()
const share = getLinkShare()
const projectId = share?.projectId ?? 0
const canEdit = (share?.permission ?? 0) >= 1

if (!share) {
	void router.replace('/')
}

const {data: project, isError} = useQuery({
	queryKey: ['share-project', projectId],
	queryFn: async () => (await projectsRead({path: {id: projectId}})).data,
	enabled: !!share,
})
watchEffect(() => {
	if (project.value?.title) {
		document.title = project.value.title
	}
})

// Projects without a colour get petrol.
const tone = computed(() => cssColor(project.value?.hex_color) ?? '#148fad')
const owner = computed(() => project.value?.owner?.name || project.value?.owner?.username)

const showDone = ref(false)
const {data: tasks, isPending} = useProjectTasks(() => projectId, () => showDone.value)
// A task just ticked off stays in place for a moment (dimmed), unless the completed ones have their own list.
const open = computed(() => (tasks.value ?? []).filter(task => !showDone.value || !task.done))
const done = computed(() => showDone.value ? (tasks.value ?? []).filter(task => task.done) : [])
const openCount = computed(() => (tasks.value ?? []).filter(task => !task.done).length)

const taskId = computed(() => Number(route.query.task) || null)
function closeDetail() {
	const query = {...route.query}
	delete query.task
	void router.push({query})
}
</script>

<template>
	<div
		v-if="share"
		class="shared"
		:style="{'--tone': tone, '--on-tone': textOn(tone)}"
	>
		<p
			v-if="isError"
			class="gone"
		>
			{{ $t('share.invalidLink') }}
		</p>
		<template v-else>
			<header>
				<!-- The check mark of the logo, cut off by the edge. -->
				<svg
					class="mark"
					viewBox="150 9 307 345"
					aria-hidden="true"
				>
					<path d="M150 185L181 185L181 190L228.5 237.5L457 9L457 53L228.5 281.5L181 234L181 262L228.5 309.5L228.5 353.5L150 275Z" />
				</svg>
				<div class="column">
					<p class="from">
						{{ owner ? $t('share.from', {name: owner}) : '' }}
					</p>
					<h1>{{ project?.title ?? '…' }}</h1>
					<p>
						<template v-if="tasks">
							{{ $t('share.openCount', {count: openCount}, openCount) }}
						</template>
						<template v-if="!canEdit">
							({{ $t('share.readOnly') }})
						</template>
					</p>
				</div>
			</header>

			<main class="column">
				<div class="paper">
					<GuestAdd
						v-if="canEdit"
						:projectId="projectId"
					/>
					<p
						v-if="isPending"
						class="empty"
					>
						{{ $t('common.loading') }}
					</p>
					<TaskList
						v-else-if="open.length"
						:tasks="open"
						:showProject="false"
						:readonly="!canEdit"
					/>
					<p
						v-else
						class="empty"
					>
						{{ canEdit ? $t('share.emptyEdit') : $t('share.empty') }}
					</p>
				</div>

				<button
					class="toggle"
					:aria-expanded="showDone"
					@click="showDone = !showDone"
				>
					{{ showDone ? $t('share.hideDone') : $t('share.showDone') }}
				</button>
				<div
					v-if="showDone && !isPending"
					class="paper"
				>
					<TaskList
						v-if="done.length"
						:tasks="done"
						:showProject="false"
						:readonly="!canEdit"
					/>
					<p
						v-else
						class="empty"
					>
						{{ $t('share.noneDone') }}
					</p>
				</div>
			</main>
			<footer>
				<AppLogo />
			</footer>
		</template>

		<div
			v-if="taskId"
			class="backdrop"
			@click="closeDetail"
		/>
		<TaskDetail
			v-if="taskId"
			:key="taskId"
			class="panel"
			:readonly="!canEdit"
			:taskId="taskId"
			@close="closeDetail"
		/>
	</div>
</template>

<style scoped>
.shared { display: flex; flex-direction: column; height: 100%; overflow-y: auto; background: light-dark(color-mix(in srgb, var(--tone) 9%, #fff), color-mix(in srgb, var(--tone) 4%, #161616)); }
.column { width: 100%; max-width: 640px; margin-inline: auto; padding-inline: 1.25rem; }
header { position: relative; flex: none; overflow: hidden; padding: 3.2rem 0 5.5rem; background: var(--tone); color: var(--on-tone); }
header .column { position: relative; }
.mark { position: absolute; top: -2.5rem; right: max(-3rem, calc(50% - 32rem)); height: calc(100% + 5rem); fill: var(--on-tone); opacity: 0.13; }
h1 { margin: 0.1rem 0 0.4rem; font-size: clamp(2.1rem, 8vw, 3.4rem); font-weight: 750; line-height: 1.05; letter-spacing: -0.025em; overflow-wrap: anywhere; text-wrap: balance; }
header p { min-height: 1.45em; margin: 0; }
main { flex: 1 0 auto; margin-top: -3rem; position: relative; }
.paper { overflow: hidden; border-radius: 12px; background: light-dark(#fff, #2a2a2a); box-shadow: 0 1px 2px rgb(0 0 0 / 0.12); }
.paper :deep(.task) { padding: 0.8rem 1rem; }
.paper :deep(.task.sub) { padding-left: calc(1rem + var(--depth) * 1.6rem); }
.paper :deep(.task:last-child) { border-bottom: 0; }
.empty { margin: 0; padding: 1.8rem 1rem; color: var(--text-muted); text-align: center; }
.toggle { display: block; margin: 0.8rem 0; padding: 0.4rem 1rem; border: 0; border-radius: 8px; background: none; color: var(--text-muted); cursor: pointer; }
.toggle:hover { color: var(--text); }
footer { flex: none; display: grid; justify-items: center; padding: 2.5rem 0 1.5rem; }
footer :deep(.logo) { height: 3.4rem; }
@media (min-width: 701px) { .panel { position: fixed; top: 0; right: 0; bottom: 0; width: min(420px, 100%); z-index: 50; box-shadow: -8px 0 30px rgb(0 0 0 / 0.18); } }
.gone { margin: 20vh auto 0; padding: 0 1.25rem; }
.backdrop { position: fixed; inset: 0; background: rgb(0 0 0 / 0.25); z-index: 40; }
</style>
