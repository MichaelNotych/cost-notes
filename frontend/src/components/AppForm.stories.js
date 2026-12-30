import { toTypedSchema } from '@vee-validate/zod'
import { fn } from 'storybook/test'
import * as z from 'zod'
import AppForm from './AppForm.vue'
import { CURRENCIES } from '@/constants'

// Waits a moment, so the submit button's loading state shows
const slowSubmit = () => fn(() => new Promise((resolve) => setTimeout(resolve, 800)))

/**
 * A vee-validate form built from a `fields` list and a zod `schema`.
 * Submit with empty fields to see the validation messages.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof AppForm> }
 */
const meta = {
	title: 'Components/AppForm',
	component: AppForm,
	argTypes: {
		// Not useful as controls
		fields: { control: false },
		schema: { control: false },
	},
}

export default meta

export const SignIn = {
	args: {
		submitText: 'Sign in',
		fields: [
			{ name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
			{ name: 'password', label: 'Password', type: 'password', placeholder: '••••••••' },
		],
		schema: toTypedSchema(
			z.object({
				email: z.string().email('Enter a valid email'),
				password: z.string().min(6, 'At least 6 characters'),
			}),
		),
		onSubmit: slowSubmit(),
	},
}

/** Fields side by side: a fixed width next to a `1fr` field (as in the category form) */
export const InlineFields = {
	args: {
		submitText: 'Add category',
		fields: [
			{ name: 'emoji', placeholder: '🏷️', width: '60px', class: 'text-center' },
			{ name: 'name', placeholder: 'Category name', width: '1fr' },
		],
		schema: toTypedSchema(
			z.object({
				emoji: z.string().min(1, 'Emoji is required'),
				name: z.string().min(1, 'Name is required'),
			}),
		),
		onSubmit: slowSubmit(),
	},
}

export const WithSelect = {
	args: {
		submitText: 'Save',
		fields: [
			{
				name: 'currency',
				label: 'Default currency',
				type: 'select',
				options: CURRENCIES.map((code) => ({ value: code, label: code })),
			},
		],
		schema: toTypedSchema(z.object({ currency: z.string().min(1) })),
		initialValues: { currency: 'USD' },
		onSubmit: slowSubmit(),
	},
}
