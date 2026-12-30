import { onMounted } from 'vue'
import ToastContainer from './ToastContainer.vue'
import AppButton from './atoms/AppButton.vue'
import { toast } from '@/plugins/toast'

/**
 * Shows the toasts fired anywhere in the app through `toast.success / error / info`.
 * Click a toast to dismiss it.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof ToastContainer> }
 */
const meta = {
	title: 'Components/ToastContainer',
	component: ToastContainer,
	parameters: { layout: 'fullscreen' },
}

export default meta

export const Playground = {
	render: () => ({
		components: { ToastContainer, AppButton },
		setup: () => ({ toast }),
		template: `
			<div class="flex flex-col gap-3 p-4 pt-24">
				<AppButton @click="toast.success('Expense saved')">Success</AppButton>
				<AppButton variant="danger" @click="toast.error('Could not reach the server')">Error</AppButton>
				<AppButton variant="secondary" @click="toast.info('This expense will be editable once it syncs')">Info</AppButton>
			</div>
			<ToastContainer />
		`,
	}),
}

/** One of each, kept on screen (duration 0) */
export const AllTypes = {
	render: () => ({
		components: { ToastContainer },
		setup() {
			onMounted(() => {
				toast.success('Expense saved', 0)
				toast.error('Could not reach the server', 0)
				toast.info('This expense will be editable once it syncs', 0)
			})
		},
		template: '<div class="h-64"><ToastContainer /></div>',
	}),
}
