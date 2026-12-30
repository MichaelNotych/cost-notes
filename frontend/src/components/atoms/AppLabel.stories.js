import AppLabel from './AppLabel.vue'

/**
 * Turns sky blue when anything inside its `group` parent has focus (see AppInput).
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof AppLabel> }
 */
const meta = {
	title: 'Atoms/AppLabel',
	component: AppLabel,
	args: { label: 'Category', name: 'category' },
}

export default meta

export const Default = {}
