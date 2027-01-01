import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import ExpenseReview from './ExpenseReview.vue'
import {
	categories,
	drafts,
	draftsToCheck,
	draftWithoutAmount,
	draftWithoutCategory,
	duplicateDraft,
	manyDrafts,
	skippedLines,
} from '@/stories/fixtures'

/**
 * Suggested expenses, checked here before they are saved. Tapping a card emits `edit`, the bin
 * emits `remove`. "Save" is off while an amount or a category is missing; fields marked
 * "Check the…" don't block it.
 *
 * The list doesn't scroll by itself. It goes into a BottomSheet, so each story has a box with the
 * sheet's colour, height and scrolling.
 *
 * @type { import('@storybook/vue3-vite').Meta<typeof ExpenseReview> }
 */
const meta = {
	title: 'Components/ExpenseReview',
	component: ExpenseReview,
	parameters: { layout: 'fullscreen' },
	decorators: [
		() => ({
			template: `
				<div class="max-h-[92dvh] overflow-y-auto scrollbar-hide rounded-t-3xl bg-zinc-900 pt-4">
					<story />
				</div>
			`,
		}),
	],
	args: {
		drafts,
		skipped: [],
		categories,
		saving: false,
		onEdit: fn(),
		onRemove: fn(),
		onSave: fn(),
		onRetry: fn(),
	},
	// Removing a card updates the `drafts` control, like the parent would
	render: (args) => {
		const [, updateArgs] = useArgs()
		const remove = (clientId) =>
			updateArgs({ drafts: args.drafts.filter((draft) => draft.clientId !== clientId) })
		return {
			components: { ExpenseReview },
			setup: () => ({ args, remove }),
			template: '<ExpenseReview v-bind="args" @remove="remove" />',
		}
	},
}

export default meta

export const Default = {}

/** The AI wasn't sure about every field, but nothing is missing, so "Save" is on */
export const NeedsChecking = { args: { drafts: draftsToCheck } }

/** The amount couldn't be read. "Save" is off until it is added */
export const NoAmount = { args: { drafts: [...drafts, draftWithoutAmount] } }

/** None of the categories fits. "Save" is off until one is chosen */
export const NoCategory = { args: { drafts: [...drafts, draftWithoutCategory] } }

export const PossibleDuplicate = { args: { drafts: [drafts[0], duplicateDraft, drafts[2]] } }

/** Tap the row to see the lines, one for every reason */
export const SkippedLines = { args: { skipped: skippedLines } }

export const Empty = { args: { drafts: [] } }

/** Cards can't be changed while they are being saved */
export const Saving = { args: { saving: true } }

/** 15 drafts: the list scrolls and "Save" stays in view */
export const ManyDrafts = { args: { drafts: manyDrafts, skipped: skippedLines } }
