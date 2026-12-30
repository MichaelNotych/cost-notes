import DailyExpense from './DailyExpense.vue'
import { expenses, pendingExpense } from '@/stories/fixtures'

/** @type { import('@storybook/vue3-vite').Meta<typeof DailyExpense> } */
const meta = {
	title: 'Components/DailyExpense',
	component: DailyExpense,
	args: { expense: expenses[0] },
}

export default meta

export const Default = {}

export const ForeignCurrency = { args: { expense: expenses[3] } }

/** Created offline, waiting to sync */
export const Pending = { args: { expense: pendingExpense } }

/** No category: falls back to 📝 */
export const NoCategory = { args: { expense: { ...expenses[0], category: null } } }

/** No title yet: shows what the user typed */
export const DescriptionOnly = {
	args: { expense: { ...expenses[0], title: '', userDescription: 'coffee with Anna' } },
}
