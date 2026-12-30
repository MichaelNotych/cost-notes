import { fn } from 'storybook/test'
import CategoryItem from './CategoryItem.vue'
import { categories } from '@/stories/fixtures'

/**
 * A row in Settings → Categories. Dragging the grip emits `drag-start`; arrow keys on the grip
 * emit `move` (-1 up, 1 down). Reordering itself lives in the parent (useDragReorder).
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof CategoryItem> }
 */
const meta = {
	title: 'Components/CategoryItem',
	component: CategoryItem,
	args: {
		category: categories[0],
		onEdit: fn(),
		onDragStart: fn(),
		onMove: fn(),
	},
}

export default meta

export const Default = {}

export const List = {
	render: (args) => ({
		components: { CategoryItem },
		setup: () => ({ args, categories }),
		template: `
			<div class="flex flex-col gap-3">
				<CategoryItem
					v-for="category in categories"
					:key="category._id"
					:category="category"
					@edit="args.onEdit"
					@drag-start="args.onDragStart"
					@move="args.onMove"
				/>
			</div>
		`,
	}),
}
