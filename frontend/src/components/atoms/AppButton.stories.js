import { fn } from 'storybook/test'
import AppButton from './AppButton.vue'
import PlusIcon from '../icons/PlusIcon.vue'

const VARIANTS = ['primary', 'secondary', 'danger', 'ghost']
const SIZES = ['sm', 'md', 'xl']

/** @type { import('@storybook/vue3-vite').Meta<typeof AppButton> } */
const meta = {
	title: 'Atoms/AppButton',
	component: AppButton,
	argTypes: {
		variant: { control: 'inline-radio', options: VARIANTS },
		size: { control: 'inline-radio', options: [...SIZES, 'icon'] },
		type: { control: 'inline-radio', options: ['button', 'submit', 'reset'] },
		// The class is built at runtime (`rounded-${rounded}`), which Tailwind can't see:
		// only values whose class also appears literally somewhere in the app get styled
		rounded: { control: 'inline-radio', options: ['none', 'md', '2xl', 'full'] },
		default: { control: 'text', description: 'Button content (default slot)' },
	},
	args: {
		default: 'Save expense',
		onClick: fn(),
	},
}

export default meta

/** @type { import('@storybook/vue3-vite').StoryObj<typeof AppButton> } */
export const Primary = {}

export const Secondary = { args: { variant: 'secondary', default: 'Cancel' } }

export const Danger = { args: { variant: 'danger', default: 'Delete' } }

export const Ghost = { args: { variant: 'ghost', default: 'Create an account' } }

export const Loading = { args: { loading: true } }

export const Disabled = { args: { disabled: true } }

export const Rounded = { args: { rounded: 'full' } }

export const Icon = {
	args: { size: 'icon', variant: 'secondary', rounded: 'full', 'aria-label': 'Add expense' },
	render: (args) => ({
		components: { AppButton, PlusIcon },
		setup: () => ({ args }),
		template: '<AppButton v-bind="args"><PlusIcon /></AppButton>',
	}),
}

export const AllVariants = {
	parameters: { controls: { disable: true } },
	render: () => ({
		components: { AppButton },
		setup: () => ({ variants: VARIANTS, sizes: SIZES }),
		template: `
			<div class="flex flex-col gap-4">
				<div v-for="variant in variants" :key="variant" class="flex flex-wrap items-center gap-3">
					<AppButton v-for="size in sizes" :key="size" :variant="variant" :size="size">
						{{ variant }} {{ size }}
					</AppButton>
				</div>
			</div>
		`,
	}),
}
