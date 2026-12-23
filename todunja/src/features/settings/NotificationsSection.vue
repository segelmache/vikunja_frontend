<script setup lang="ts">
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'
import {usePushState, useSetPush, useSetPushOverdue, useTestPush} from '@/api/queries/push'
import {showToast} from '@/ui/toast'
import ToggleSwitch from '@/ui/ToggleSwitch.vue'

defineProps<{publicKey: string}>()

const {t} = useI18n()
const {data: state} = usePushState()
const setPush = useSetPush()
const setOverdue = useSetPushOverdue()
const test = useTestPush()

// Why there is no switch, if there is none.
const obstacle = computed(() => {
	if (!state.value) {
		return null
	}
	if (state.value.support !== 'ok') {
		return state.value.support
	}
	return state.value.permission === 'denied' ? 'denied' : null
})
const on = computed(() => state.value?.subscribed === true && state.value.permission === 'granted')
</script>

<template>
	<div>
		<p class="note">
			{{ $t('settings.push.hint') }}
		</p>
		<p
			v-if="obstacle"
			class="obstacle"
			role="status"
		>
			{{ $t(`settings.push.${obstacle}`) }}
		</p>
		<template v-else-if="state">
			<div class="row">
				<ToggleSwitch
					:modelValue="on"
					:label="$t('settings.push.enable')"
					@update:modelValue="value => setPush.mutate({on: value, publicKey})"
				/>
				<p class="note">
					{{ $t('settings.push.enableHint') }}
				</p>
			</div>
			<template v-if="on">
				<div class="row">
					<ToggleSwitch
						:modelValue="state.overdue"
						:label="$t('settings.push.overdue')"
						@update:modelValue="value => setOverdue.mutate(value)"
					/>
					<p class="note">
						{{ $t('settings.push.overdueHint') }}
					</p>
				</div>
				<button
					:disabled="test.isPending.value"
					@click="test.mutate(undefined, {onSuccess: () => showToast(t('settings.push.testSent'))})"
				>
					{{ $t('settings.push.test') }}
				</button>
			</template>
		</template>
	</div>
</template>

<style scoped>
.note { margin: 0.3rem 0 0; font-size: 0.85rem; color: var(--text-muted); }
.row { padding: 0.9rem 0; border-bottom: 1px solid var(--border); }
.obstacle { margin: 1rem 0; padding: 0.8rem; border: 1px solid var(--border); border-radius: 8px; }
button { margin-top: 1rem; border: 0; border-radius: 8px; padding: 0.45rem 0.9rem; background: var(--accent); color: var(--accent-contrast); font: inherit; font-weight: 600; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
</style>
