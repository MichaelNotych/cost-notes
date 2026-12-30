import { setup } from '@storybook/vue3-vite'
import { themes } from 'storybook/theming'
import { MINIMAL_VIEWPORTS } from 'storybook/viewport'
import { createMemoryHistory, createRouter } from 'vue-router'
import { LS_KEYS } from '@/constants'
import { createToastPlugin, toast } from '@/plugins/toast'
import { TODAY } from '@/stories/fixtures'
import { setToday } from './today'
import './preview.css'

// Stand-in pages, so RouterLink works without the real router (it loads every view and the auth guard)
const Page = { render: () => null }
const routes = ['/', '/week', '/calendar', '/settings', '/auth', '/welcome'].map((path) => ({
	path,
	component: Page,
}))

setup((app) => {
	app.use(createRouter({ history: createMemoryHistory(), routes }))
	app.use(createToastPlugin())
})

/** @type { import('@storybook/vue3-vite').Preview } */
const preview = {
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		controls: {
			matchers: { color: /(background|color)$/i },
		},
		docs: {
			theme: themes.dark,
		},
		viewport: {
			options: {
				// Same size as the landing screenshots and the e2e phone
				phone: {
					name: 'Phone (390×844)',
					styles: { width: '390px', height: '844px' },
					type: 'mobile',
				},
				...MINIMAL_VIEWPORTS,
			},
		},
	},
	initialGlobals: {
		viewport: { value: 'phone', isRotated: false },
	},
	// Every story starts from the same state: a fixed "today" (override with
	// `parameters.date`), none of the app's cached data, no toasts left over
	beforeEach({ parameters }) {
		setToday(parameters.date ?? TODAY)
		Object.values(LS_KEYS).forEach((key) => localStorage.removeItem(key))
		toast.state.toasts = []
	},
}

export default preview
