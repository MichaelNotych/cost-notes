<script setup>
import { computed, nextTick, ref } from 'vue'
import AppButton from '@/components/atoms/AppButton.vue'
import ChevronIcon from '@/components/icons/ChevronIcon.vue'
import TrashIcon from '@/components/icons/TrashIcon.vue'
import { useNumberFormat } from '@/composables/useNumberFormat'
import getCurrencySymbolFromCode from '@/plugins/currencies'

const props = defineProps({
	/** `{ clientId, title, amount, currency, category, date, source, check, duplicateOf }` */
	drafts: { type: Array, required: true },
	/** Lines that aren't expenses: `{ source, reason }` */
	skipped: { type: Array, default: () => [] },
	categories: { type: Array, required: true },
	saving: { type: Boolean, default: false },
})
const emit = defineEmits(['edit', 'remove', 'save', 'retry'])

const { formatAmount } = useNumberFormat()

const SKIP_REASONS = {
	income: 'This is income, not an expense',
	refund: 'This is a refund, not an expense',
	currency: "The app doesn't support this currency",
	unreadable: "This line couldn't be read",
	other: "This doesn't look like an expense",
}

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// ---------- Days ----------

// new Date('2026-12-15') is midnight UTC, which is the day before in some time zones
const toLocalDate = (day) => {
	const [y, m, d] = day.split('-').map(Number)
	return new Date(y, m - 1, d)
}

// Always "14 Dec", whatever the phone's language: it sits inside English sentences
const formatDate = (day, options) => {
	const date = toLocalDate(day)
	return date.toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		...(date.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }),
		...options,
	})
}

const formatDay = (day) => {
	const target = toLocalDate(day).toDateString()
	const date = new Date()
	if (date.toDateString() === target) return 'Today'
	date.setDate(date.getDate() - 1)
	if (date.toDateString() === target) return 'Yesterday'
	return formatDate(day, { weekday: 'short' })
}

// ---------- Cards ----------

const cards = computed(() =>
	props.drafts.map((draft) => {
		// Not found when none fits, or when it was deleted after the draft was made
		const category = props.categories.find((c) => c._id === draft.category)
		// A missing category already says "Choose a category"
		const notes = draft.check
			.filter((field) => field !== 'category' || category)
			.map((field) => `Check the ${field}`)
		if (draft.duplicateOf) {
			const { title, date } = draft.duplicateOf
			notes.push(`Looks like ${title}, saved ${formatDate(date)}`)
		}
		return {
			...draft,
			category,
			// "180", not "180.00": easier to compare with the words it came from
			amountText: formatAmount(draft.amount).replace('.00', ''),
			currencySymbol: getCurrencySymbolFromCode(draft.currency) || draft.currency,
			day: formatDay(draft.date),
			notes,
		}
	}),
)

// Amber for a field the user should check, otherwise its usual colour
const colorOf = (card, field, usual = '') => (card.check.includes(field) ? 'text-amber-400' : usual)

// Why "Save" is off, for example "2 expenses have no category". Empty when nothing is missing
const missingText = computed(() => {
	const noAmount = cards.value.filter((card) => !card.amount).length
	const noCategory = cards.value.filter((card) => !card.category).length
	return [
		noAmount && `${count(noAmount, 'expense has', 'expenses have')} no amount`,
		noCategory && `${count(noCategory, 'expense has', 'expenses have')} no category`,
	]
		.filter(Boolean)
		.join(', ')
})

// ---------- Skipped lines ----------

const isSkippedOpen = ref(false)
const skippedBox = ref(null)

const toggleSkipped = async () => {
	isSkippedOpen.value = !isSkippedOpen.value
	if (!isSkippedOpen.value) return
	// In a long list the lines would open behind the save button
	await nextTick()
	skippedBox.value.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
</script>

<template>
	<!-- The parent scrolls (BottomSheet does), so the save button can stick to its bottom edge -->
	<div>
		<div class="px-4 pb-2 space-y-2">
			<p v-if="!cards.length" class="py-10 text-center text-lg font-medium text-zinc-200">
				No expenses found
			</p>

			<ul v-else class="space-y-2">
				<li v-for="card in cards" :key="card.clientId" class="relative">
					<button
						type="button"
						:disabled="saving"
						class="block w-full py-3 pl-4 pr-12 rounded-2xl bg-zinc-800 text-left wrap-anywhere transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sky-500 enabled:cursor-pointer enabled:hover:bg-zinc-700/70 enabled:active:bg-zinc-700 disabled:opacity-60"
						@click="emit('edit', card.clientId)"
					>
						<!-- Amount -->
						<span
							v-if="card.amount"
							class="flex flex-wrap items-baseline gap-x-1.5 text-3xl font-bold tabular-nums tracking-tight"
						>
							<span :class="colorOf(card, 'amount', 'text-white')">
								{{ card.amountText }}
							</span>
							<span
								class="text-xl"
								:class="colorOf(card, 'currency', 'text-zinc-400')"
							>
								{{ card.currencySymbol }}
							</span>
						</span>
						<span v-else class="block text-3xl font-bold tracking-tight text-amber-400">
							No amount
						</span>

						<!-- Title -->
						<span class="block mt-0.5 font-medium text-zinc-100">{{ card.title }}</span>

						<!-- Category and day -->
						<span class="flex flex-wrap gap-x-1.5 mt-0.5 text-sm text-zinc-300">
							<span v-if="card.category" :class="colorOf(card, 'category')">
								{{ card.category.emoji }} {{ card.category.name }}
							</span>
							<span v-else class="text-amber-400">Choose a category</span>
							<span aria-hidden="true">·</span>
							<span :class="colorOf(card, 'date')">{{ card.day }}</span>
						</span>

						<!-- The words it came from -->
						<span class="block mt-1.5 text-xs text-zinc-400">“{{ card.source }}”</span>

						<!-- What to look at -->
						<span v-if="card.notes.length" class="flex flex-wrap gap-1.5 mt-2">
							<span
								v-for="note in card.notes"
								:key="note"
								class="px-2 py-1 rounded-lg bg-amber-400/10 text-xs font-medium text-amber-400"
							>
								{{ note }}
							</span>
						</span>
					</button>

					<!-- Next to the card's button, not inside it: buttons can't be nested -->
					<button
						type="button"
						:disabled="saving"
						:aria-label="`Remove ${card.title}`"
						class="absolute top-1 right-1 flex items-center justify-center size-11 rounded-full text-zinc-400 transition-colors outline-none focus-visible:text-sky-400 enabled:cursor-pointer enabled:hover:text-red-400 enabled:active:text-red-400 disabled:opacity-60"
						@click="emit('remove', card.clientId)"
					>
						<TrashIcon />
					</button>
				</li>
			</ul>

			<!-- Skipped lines. The scroll margin leaves room for the save button -->
			<div
				v-if="skipped.length"
				ref="skippedBox"
				class="scroll-mb-32 rounded-2xl bg-zinc-800/50 text-sm text-zinc-400 wrap-anywhere"
			>
				<button
					type="button"
					:aria-expanded="isSkippedOpen"
					class="flex items-center justify-between w-full px-4 py-3 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
					@click="toggleSkipped"
				>
					{{ count(skipped.length, 'line') }} skipped
					<ChevronIcon
						class="transition-transform"
						:class="{ 'rotate-180': isSkippedOpen }"
					/>
				</button>
				<ul v-if="isSkippedOpen" class="px-4 pb-3 space-y-2.5">
					<li v-for="(line, index) in skipped" :key="index">
						<p class="text-zinc-300">“{{ line.source }}”</p>
						<p class="text-xs">{{ SKIP_REASONS[line.reason] }}</p>
					</li>
				</ul>
			</div>
		</div>

		<!-- Actions -->
		<div class="sticky bottom-0 px-4 pt-2 pb-4 bg-zinc-900">
			<p v-if="missingText" class="pb-2 text-center text-sm text-amber-400">
				{{ missingText }}
			</p>
			<AppButton
				v-if="cards.length"
				size="xl"
				rounded="2xl"
				class="w-full"
				:disabled="!!missingText"
				:loading="saving"
				@click="emit('save')"
			>
				Save {{ count(cards.length, 'expense') }}
			</AppButton>
			<AppButton v-else size="xl" rounded="2xl" class="w-full" @click="emit('retry')">
				Try again
			</AppButton>
		</div>
	</div>
</template>
