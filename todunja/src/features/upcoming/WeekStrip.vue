<script setup lang="ts">
import {currentLocale} from '@/i18n'
import {computed, ref, watch} from 'vue'
import {addDays, startOfDay} from '@/domain/dates'
import {dayKey, weekdayInitials, weekOf} from '@/domain/grouping'
import Icon from '@/ui/Icon.vue'

const props = defineProps<{selected: Date, counts: Record<string, number>}>()
const emit = defineEmits<{select: [date: Date]}>()

const anchor = ref(props.selected)
watch(() => props.selected, value => anchor.value = value)

const initials = computed(() => weekdayInitials(currentLocale()))
const days = computed(() => weekOf(anchor.value))
const month = computed(() => anchor.value.toLocaleDateString(currentLocale(), {month: 'short', year: 'numeric'}))
const todayKey = dayKey(startOfDay(new Date()))

function shift(weeks: number) {
	const target = addDays(weekOf(anchor.value)[0]!, weeks * 7)
	// Landing on the current week selects today instead of its Monday.
	const week = weekOf(target).map(dayKey)
	emit('select', week.includes(todayKey) ? startOfDay(new Date()) : target)
}
</script>

<template>
	<div class="strip">
		<div class="head">
			<span class="month">{{ month }}</span>
			<button
				class="nav"
				:aria-label="$t('upcoming.prevWeek')"
				@click="shift(-1)"
			>
				<Icon
					name="chevron"
					class="flip"
				/>
			</button>
			<button
				class="nav"
				:aria-label="$t('upcoming.nextWeek')"
				@click="shift(1)"
			>
				<Icon name="chevron" />
			</button>
		</div>
		<div
			class="days"
			role="group"
			:aria-label="$t('upcoming.week')"
		>
			<button
				v-for="(day, i) in days"
				:key="dayKey(day)"
				class="day"
				:class="{selected: dayKey(day) === dayKey(selected), today: dayKey(day) === todayKey}"
				:aria-label="day.toLocaleDateString(currentLocale(), {weekday: 'long', day: 'numeric', month: 'long'})"
				@click="emit('select', day)"
			>
				<span class="wd">{{ initials[i] }}</span>
				<span class="num">{{ day.getDate() }}</span>
				<span
					class="dot"
					:class="{on: counts[dayKey(day)]}"
				/>
			</button>
		</div>
	</div>
</template>

<style scoped>
.strip { margin-bottom: 1.2rem; }
.head { display: flex; align-items: center; gap: 0.2rem; margin-bottom: 0.5rem; }
.month { flex: 1; font-weight: 600; }
.nav { background: none; border: 0; cursor: pointer; color: var(--text-muted); display: grid; padding: 0.2rem; }
.flip { transform: scaleX(-1); }
.days { display: grid; grid-template-columns: repeat(7, 1fr); }
.day { display: grid; justify-items: center; gap: 0.15rem; background: none; border: 0; cursor: pointer; padding: 0.2rem 0; color: var(--text); }
.wd { font-size: 0.72rem; color: var(--text-muted); }
.num { width: 2.1rem; height: 2.1rem; display: grid; place-items: center; border-radius: 50%; font-size: 1rem; }
.day.today .num { color: var(--accent); font-weight: 700; }
.day.selected .num { background: var(--accent); color: var(--accent-contrast); }
.dot { width: 4px; height: 4px; border-radius: 50%; }
.dot.on { background: var(--text-muted); }
</style>
