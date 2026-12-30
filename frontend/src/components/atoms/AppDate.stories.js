import AppDate from './AppDate.vue'
import { daysAgo } from '@/stories/fixtures'

/**
 * Shows a date as `DD/MM`, or a range as `DD/MM - DD/MM` when both `startDate` and `endDate` are set.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof AppDate> }
 */
const meta = {
	title: 'Atoms/AppDate',
	component: AppDate,
	argTypes: {
		date: { control: 'text' },
		startDate: { control: 'text' },
		endDate: { control: 'text' },
		variant: { control: 'inline-radio', options: ['default', 'subtitle', 'small'] },
	},
	args: { date: daysAgo(0) },
}

export default meta

export const SingleDate = {}

/** Monday to Sunday of the current week */
export const Range = {
	args: { date: null, startDate: daysAgo(2), endDate: daysAgo(-4) },
}

export const Small = { args: { variant: 'small' } }

/** The slot replaces the formatted date */
export const CustomText = {
	render: (args) => ({
		components: { AppDate },
		setup: () => ({ args }),
		template: '<AppDate v-bind="args">Today</AppDate>',
	}),
}
