import Card from './Card.vue'
import DailyExpense from './DailyExpense.vue'
import { todaysExpenses } from '@/stories/fixtures'

/** @type { import('@storybook/vue3-vite').Meta<typeof Card> } */
const meta = {
	title: 'Components/Card',
	component: Card,
	argTypes: {
		default: { control: 'text', description: 'Card content (default slot)' },
	},
	args: { default: 'Anything can go in a card.' },
}

export default meta

export const Default = {}

export const WithExpenses = {
	parameters: { controls: { disable: true } },
	render: () => ({
		components: { Card, DailyExpense },
		setup: () => ({ expenses: todaysExpenses }),
		template: `
			<Card>
				<DailyExpense v-for="expense in expenses" :key="expense._id" :expense="expense" />
			</Card>
		`,
	}),
}
