// Every icon in src/components/icons, picked up automatically
const modules = import.meta.glob('./*Icon.vue', { eager: true })
const icons = Object.entries(modules)
	.map(([path, module]) => ({ name: path.slice(2, -4), component: module.default }))
	.sort((a, b) => a.name.localeCompare(b.name))

/**
 * All icons take a `size` prop. Like AppButton's `rounded`, it becomes a runtime class
 * (`size-${size}`), so only sizes whose class appears elsewhere in the app actually apply.
 *
 * @type { import('@storybook/vue3-vite').Meta }
 */
const meta = {
	title: 'Icons/Gallery',
	argTypes: {
		size: { control: 'inline-radio', options: ['3', '4', '5', '6'] },
	},
	args: { size: '5' },
}

export default meta

export const Gallery = {
	render: (args) => ({
		setup: () => ({ args, icons }),
		template: `
			<div class="grid grid-cols-3 gap-4">
				<div v-for="icon in icons" :key="icon.name" class="flex flex-col items-center gap-2 p-3 rounded-xl bg-zinc-900/40">
					<component :is="icon.component" :size="args.size" class="text-gray-200" />
					<span class="text-xs text-gray-400">{{ icon.name }}</span>
				</div>
			</div>
		`,
	}),
}
