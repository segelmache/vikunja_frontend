<script setup lang="ts">
import {useCurrentUser} from '@/api/queries/user'
import ProjectTasks from '@/features/tasks/ProjectTasks.vue'

const {data: user} = useCurrentUser()
</script>

<template>
	<ProjectTasks
		v-if="user?.settings?.default_project_id"
		:projectId="user.settings.default_project_id"
		:title="$t('nav.inbox')"
		viewKey="inbox"
	/>
</template>
