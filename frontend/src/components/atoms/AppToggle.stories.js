import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import AppToggle from './AppToggle.vue'

/** @type { import('@storybook/vue3-vite').Meta<typeof AppToggle> } */
const meta = {
	title: 'Atoms/AppToggle',
	component: AppToggle,
	argTypes: {
		size: { control: 'inline-radio', options: ['md', 'lg'] },
	},
	args: {
		modelValue: false,
		label: '',
		'onUpdate:modelValue': fn(),
	},
	// Clicking the switch updates the `modelValue` control, like v-model would
	render: (args) => {
		const [, updateArgs] = useArgs()
		return {
			components: { AppToggle },
			setup: () => ({ args, update: (modelValue) => updateArgs({ modelValue }) }),
			template: '<AppToggle v-bind="args" @update:model-value="update" />',
		}
	},
}

export default meta

export const Off = {}

export const On = { args: { modelValue: true } }

export const WithLabel = { args: { label: 'Show amounts on the heatmap' } }
