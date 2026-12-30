import AppInput from './AppInput.vue'

/**
 * Attributes that aren't props (placeholder, type, name, disabled…) go straight to the `<input>`.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof AppInput> }
 */
const meta = {
	title: 'Atoms/AppInput',
	component: AppInput,
	argTypes: {
		type: { control: 'inline-radio', options: ['text', 'email', 'password', 'number'] },
	},
	args: {
		name: 'email',
		type: 'email',
		placeholder: 'you@example.com',
	},
}

export default meta

export const Default = {}

export const WithLabel = { args: { label: 'Email' } }

export const WithError = {
	args: { label: 'Email', value: 'not-an-email', errorMessage: 'Enter a valid email' },
}

export const NumberInput = {
	args: { name: 'amount', type: 'number', label: 'Amount', placeholder: '0.00' },
}

export const Disabled = { args: { label: 'Email', disabled: true, value: 'demo@costnotes.app' } }
