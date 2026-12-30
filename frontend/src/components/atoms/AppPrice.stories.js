import AppPrice from './AppPrice.vue'
import { CURRENCIES } from '@/constants'

/** @type { import('@storybook/vue3-vite').Meta<typeof AppPrice> } */
const meta = {
	title: 'Atoms/AppPrice',
	component: AppPrice,
	argTypes: {
		currency: { control: 'select', options: CURRENCIES },
	},
	args: { amount: 12.5, currency: 'USD' },
}

export default meta

export const Default = {}

export const Euro = { args: { amount: 28, currency: 'EUR' } }

export const LargeAmount = { args: { amount: 1250000, currency: 'VND' } }

export const Zero = { args: { amount: 0 } }

/** Every currency the expense form offers */
export const AllCurrencies = {
	parameters: { controls: { disable: true } },
	render: () => ({
		components: { AppPrice },
		setup: () => ({ currencies: CURRENCIES }),
		template: `
			<div class="flex flex-col gap-2">
				<AppPrice v-for="currency in currencies" :key="currency" :amount="1234.5" :currency="currency" />
			</div>
		`,
	}),
}
