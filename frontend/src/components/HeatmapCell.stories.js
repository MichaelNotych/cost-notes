import HeatmapCell from './HeatmapCell.vue'

/**
 * One day of the week heatmap. The colour is `amount` relative to `maxAmount`.
 * The cell grows to fill its flex row, so these stories give it a fixed-width row.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof HeatmapCell> }
 */
const meta = {
	title: 'Components/HeatmapCell',
	component: HeatmapCell,
	decorators: [() => ({ template: '<div class="flex w-24"><story /></div>' })],
	args: { amount: 40, maxAmount: 100 },
}

export default meta

export const Default = {}

export const NoSpending = { args: { amount: 0 } }

export const Today = { args: { isToday: true } }

export const Future = { args: { amount: 0, isFuture: true } }

export const WithAmount = { args: { amount: 1250, maxAmount: 2000, showAmount: true } }

/** Every intensity step, from the lightest spend to the busiest day */
export const IntensityScale = {
	parameters: { controls: { disable: true } },
	decorators: [() => ({ template: '<div class="w-full"><story /></div>' })],
	render: () => ({
		components: { HeatmapCell },
		setup: () => ({ amounts: [0, 10, 30, 50, 70, 85, 100] }),
		template: `
			<div class="flex">
				<HeatmapCell v-for="amount in amounts" :key="amount" :amount="amount" :max-amount="100" show-amount />
			</div>
		`,
	}),
}
