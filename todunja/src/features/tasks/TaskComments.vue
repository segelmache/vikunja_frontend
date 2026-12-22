<script setup lang="ts">
import {currentLocale} from '@/i18n'
import DOMPurify from 'dompurify'
import {ref} from 'vue'
import {useAddComment, useComments, useDeleteComment} from '@/api/queries/comments'
import {useCurrentUser} from '@/api/queries/user'
import {plainToHtml} from '@/domain/richtext'

const props = defineProps<{taskId: number}>()

const {data: comments} = useComments(() => props.taskId)
const {data: user} = useCurrentUser()
const add = useAddComment()
const del = useDeleteComment()
const draft = ref('')

const when = (iso: string | undefined) => iso ? new Date(iso).toLocaleString(currentLocale(), {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) : ''

function submit() {
	const html = plainToHtml(draft.value)
	if (html) {
		add.mutate({taskId: props.taskId, html})
		draft.value = ''
	}
}
</script>

<template>
	<section>
		<h3>
			{{ $t('comment.heading') }}<template v-if="comments?.length">
				· {{ comments.length }}
			</template>
		</h3>
		<ul
			v-if="comments?.length"
			class="comments"
		>
			<li
				v-for="c in comments"
				:key="c.id"
			>
				<div class="meta">
					<strong>{{ c.author?.name || c.author?.username }}</strong>
					<span>{{ when(c.created) }}</span>
					<button
						v-if="c.author?.id === user?.id"
						class="del"
						:aria-label="$t('comment.delete')"
						@click="del.mutate({taskId, commentId: c.id!})"
					>
						✕
					</button>
				</div>
				<!-- Sanitized: comments are HTML written by anyone with access to the task. -->
				<div
					class="text"
					v-html="DOMPurify.sanitize(c.comment ?? '')"
				/>
			</li>
		</ul>
		<form @submit.prevent="submit">
			<textarea
				v-model="draft"
				rows="2"
				:placeholder="$t('comment.write')"
				:aria-label="$t('comment.writeAria')"
				@keydown.enter.ctrl.prevent="submit"
				@keydown.enter.meta.prevent="submit"
			/>
			<button
				type="submit"
				:disabled="!draft.trim()"
			>
				{{ $t('comment.send') }}
			</button>
		</form>
	</section>
</template>

<style scoped>
h3 { margin: 0 0 0.4rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.comments { list-style: none; margin: 0 0 0.6rem; padding: 0; display: grid; gap: 0.7rem; }
.meta { display: flex; gap: 0.6rem; align-items: baseline; font-size: 0.8rem; color: var(--text-muted); }
.meta strong { color: var(--text); }
.del { margin-left: auto; background: none; border: 0; cursor: pointer; color: var(--text-muted); opacity: 0.6; }
.text { overflow-wrap: anywhere; }
.text :deep(p) { margin: 0.2rem 0; }
form { display: grid; gap: 0.4rem; justify-items: end; }
textarea { width: 100%; border: 1px solid var(--border); border-radius: 6px; padding: 0.4rem 0.5rem; background: var(--bg); color: var(--text); font: inherit; resize: vertical; }
form button { background: var(--accent); color: var(--accent-contrast); border: 0; border-radius: 6px; padding: 0.35rem 0.9rem; cursor: pointer; }
form button:disabled { opacity: 0.4; cursor: default; }
</style>
