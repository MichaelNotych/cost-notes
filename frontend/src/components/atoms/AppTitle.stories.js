import AppTitle from './AppTitle.vue'

const VARIANTS = ['default', 'subtitle', 'small']

/** @type { import('@storybook/vue3-vite').Meta<typeof AppTitle> } */
const meta = {
	title: 'Atoms/AppTitle',
	component: AppTitle,
	argTypes: {
		variant: { control: 'inline-radio', options: VARIANTS },
		default: { control: 'text', description: 'Title text (default slot)' },
	},
	args: { default: 'This week' },
}

export default meta

export const Default = {}

export const Subtitle = { args: { variant: 'subtitle' } }

export const Small = { args: { variant: 'small' } }

export const AllVariants = {
	parameters: { controls: { disable: true } },
	render: () => ({
		components: { AppTitle },
		setup: () => ({ variants: VARIANTS }),
		template: `
			<div class="flex flex-col gap-3">
				<AppTitle v-for="variant in variants" :key="variant" :variant="variant">
					{{ variant }}
				</AppTitle>
			</div>
		`,
	}),
}
