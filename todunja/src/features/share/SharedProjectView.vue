<script setup lang="ts">
import {computed, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useQuery} from '@tanstack/vue-query'
import {projectsRead} from '@/api/generated'
import {getLinkShare, setLinkShare} from '@/api/session'
import {useProjectTasks} from '@/api/queries/tasks'
import QuickAddForm from '@/features/quickadd/QuickAddForm.vue'
import SectionList from '@/features/sections/SectionList.vue'
import TaskDetail from '@/features/tasks/TaskDetail.vue'

// What a visitor with a share link sees: the one shared project, no account, no sidebar.
const route = useRoute()
const router = useRouter()
const share = getLinkShare()
const projectId = share?.projectId ?? 0
const canEdit = (share?.permission ?? 0) >= 1

if (!share) {
	void router.replace('/')
}

const {data: project} = useQuery({
	queryKey: ['share-project', projectId],
	queryFn: async () => (await projectsRead({path: {id: projectId}})).data,
	enabled: !!share,
})
const showDone = ref(false)
const {data: tasks, isPending} = useProjectTasks(() => projectId, () => showDone.value)
const visible = computed(() => (tasks.value ?? []).filter(task => showDone.value || !task.done))
const adding = ref(false)

const taskId = computed(() => Number(route.query.task) || null)
function closeDetail() {
	const query = {...route.query}
	delete query.task
	void router.push({query})
}

function leave() {
	setLinkShare(null)
	void router.replace('/')
}
</script>

<template>
	<div
		v-if="share"
		class="shared"
	>
		<main>
			<header>
				<h1>{{ project?.title ?? '…' }}</h1>
				<span class="badge">{{ canEdit ? $t('share.canEdit') : $t('share.readOnly') }}</span>
				<button
					class="link"
					@click="leave"
				>
					{{ $t('share.leave') }}
				</button>
			</header>
			<label class="done">
				<input
					v-model="showDone"
					type="checkbox"
				>
				{{ $t('share.showDone') }}
			</label>
			<p v-if="isPending">
				{{ $t('common.loading') }}
			</p>
			<template v-else>
				<SectionList
					:tasks="visible"
					:sectionId="0"
					flat
				/>
				<p
					v-if="!visible.length"
					class="empty"
				>
					{{ $t('project.empty') }}
				</p>
				<template v-if="canEdit">
					<QuickAddForm
						v-if="adding"
						autofocus
						:projectId="projectId"
						@cancel="adding = false"
					/>
					<button
						v-else
						class="add"
						@click="adding = true"
					>
						{{ $t('nav.addTask') }}
					</button>
				</template>
			</template>
		</main>
		<div
			v-if="taskId"
			class="backdrop"
			@click="closeDetail"
		/>
		<TaskDetail
			v-if="taskId"
			:key="taskId"
			:taskId="taskId"
			@close="closeDetail"
		/>
	</div>
</template>

<style scoped>
.shared { height: 100%; overflow-y: auto; }
main { max-width: 720px; margin: 0 auto; padding: 2rem 1.5rem; }
header { display: flex; align-items: center; gap: 0.8rem; }
h1 { font-size: 1.3rem; margin: 0; flex: 1; }
.badge { font-size: 0.75rem; color: var(--text-muted); border: 1px solid var(--border); border-radius: 999px; padding: 0.1rem 0.6rem; }
.link, .add { background: none; border: 0; cursor: pointer; font: inherit; color: var(--text-muted); }
.add { padding: 0.6rem 0; }
.done { display: flex; gap: 0.5rem; align-items: center; margin: 1rem 0; color: var(--text-muted); font-size: 0.9rem; }
.empty { color: var(--text-muted); }
.backdrop { position: fixed; inset: 0; background: rgb(0 0 0 / 0.25); z-index: 40; }
</style>
