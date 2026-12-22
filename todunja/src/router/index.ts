import {createRouter, createWebHistory} from 'vue-router'
import {SHARED_PATH, isLoggedIn} from '@/api/session'

export const router = createRouter({
	history: createWebHistory(),
	routes: [
		{path: '/login', name: 'login', component: () => import('@/features/auth/LoginView.vue'), meta: {public: true}},
		// Same address scheme as Vikunja's own frontend, so one link works on either.
		{path: '/share/:hash/auth', name: 'share-auth', component: () => import('@/features/share/ShareAuthView.vue'), meta: {public: true}},
		{path: SHARED_PATH, name: 'shared', component: () => import('@/features/share/SharedProjectView.vue'), meta: {public: true}},
		{
			path: '/',
			component: () => import('@/features/shell/AppShell.vue'),
			children: [
				{path: '', name: 'inbox', component: () => import('@/features/inbox/InboxView.vue')},
				{path: 'today', name: 'today', component: () => import('@/features/today/TodayView.vue')},
				{path: 'upcoming', name: 'upcoming', component: () => import('@/features/upcoming/UpcomingView.vue')},
				{path: 'browse', name: 'browse', component: () => import('@/features/shell/BrowseView.vue')},
				{path: 'settings/:section?', name: 'settings', component: () => import('@/features/settings/SettingsView.vue')},
				{path: 'auth/openid/:provider', name: 'openid-link', component: () => import('@/features/settings/OpenIdLinkView.vue')},
				{path: 'filters-labels', name: 'filters-labels', component: () => import('@/features/filters/FiltersLabelsView.vue')},
				{path: 'filters/:id', name: 'filter', component: () => import('@/features/filters/FilterView.vue')},
				{path: 'projects', name: 'projects', component: () => import('@/features/projects/ProjectsView.vue')},
				{path: 'labels/:id', name: 'label', component: () => import('@/features/labels/LabelView.vue')},
				{path: 'projects/:id', name: 'project', component: () => import('@/features/inbox/ProjectView.vue')},
			],
		},
		{path: '/:pathMatch(.*)*', redirect: '/'},
	],
})

router.beforeEach(to => {
	if (!to.meta.public && !isLoggedIn()) {
		return {name: 'login', query: to.fullPath !== '/' ? {redirect: to.fullPath} : {}}
	}
	if (to.name === 'login' && isLoggedIn()) {
		return {name: 'inbox'}
	}
})
