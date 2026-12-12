import { createRouter, createWebHistory } from 'vue-router'
import AuthView from '../views/AuthView.vue'
import ExpensesView from '../views/ExpensesView.vue'

import { useAuthStore } from '@/stores/auth'
import WeekView from '@/views/WeekView.vue'
import CalendarView from '@/views/CalendarView.vue'
import SettingsView from '@/views/SettingsView.vue'
import LandingView from '@/views/LandingView.vue'

const router = createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	// Every tab opens at the top,
	// the calendar always opens at the bottom
	scrollBehavior: (to) => (to.meta.managesScroll ? false : { top: 0 }),
	routes: [
		{
			path: '/welcome',
			name: 'LandingView',
			component: LandingView,
			meta: { guestOnly: true },
		},
		{
			path: '/auth',
			name: 'AuthView',
			component: AuthView,
		},
		{
			path: '/',
			name: 'ExpensesView',
			component: ExpensesView,
			meta: { requiresAuth: true },
		},
		{
			path: '/week',
			name: 'WeekView',
			component: WeekView,
			meta: { requiresAuth: true },
		},
		{
			path: '/calendar',
			name: 'CalendarView',
			component: CalendarView,
			meta: { requiresAuth: true, managesScroll: true },
		},
		{
			path: '/settings',
			name: 'SettingsView',
			component: SettingsView,
			meta: { requiresAuth: true },
		},
	],
})

router.beforeEach((to, from, next) => {
	const authStore = useAuthStore()
	if (to.meta.guestOnly && authStore.isAuthenticated) {
		next({ name: 'ExpensesView' })
	} else if (to.meta.requiresAuth) {
		if (authStore.isAuthenticated) {
			next()
		} else {
			// Logged-out visitors to the home page see the landing, deep links go to sign-in
			next({ name: to.name === 'ExpensesView' ? 'LandingView' : 'AuthView' })
		}
	} else {
		next()
	}
})

export default router
