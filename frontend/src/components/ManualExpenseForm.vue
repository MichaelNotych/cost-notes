<script setup>
import { ref, computed } from 'vue'
import { useExpensesStore } from '@/stores/expenses'
import { useCategoriesStore } from '@/stores/categories'
import { LS_KEYS, CURRENCIES } from '@/constants'
import BackspaceIcon from './icons/BackspaceIcon.vue'
import TrashIcon from './icons/TrashIcon.vue'
import AppButton from '@/components/atoms/AppButton.vue'
import getCurrencySymbolFromCode from '@/plugins/currencies'

const props = defineProps({
	initialDate: { type: String, default: '' },
	// When provided, the form edits this expense instead of creating a new one
	expense: { type: Object, default: null },
})
const emit = defineEmits(['done'])

const expensesStore = useExpensesStore()
const categoriesStore = useCategoriesStore()

const toInputDate = (date) => {
	const d = new Date(date)
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const isEditing = computed(() => !!props.expense)

const amountStr = ref(props.expense ? String(Number(props.expense.amount) || 0) : '0')
const note = ref(props.expense?.title || props.expense?.userDescription || '')
const selectedCategory = ref(
	props.expense
		? props.expense.category?._id || props.expense.category
		: categoriesStore.categories[0]?._id || null,
)
const selectedCurrency = ref(
	props.expense?.currency || localStorage.getItem(LS_KEYS.LAST_CURRENCY) || 'USD',
)
const initialDateStr = props.expense ? toInputDate(props.expense.createdAt) : props.initialDate
const selectedDateStr = ref(initialDateStr)
const isSubmitting = ref(false)
const isDeleting = ref(false)

const currencySymbol = computed(
	() => getCurrencySymbolFromCode(selectedCurrency.value) || selectedCurrency.value,
)

const canSave = computed(() => {
	const val = parseFloat(amountStr.value)
	return !isNaN(val) && val > 0 && selectedCategory.value
})

// Shrinks the amount as it grows so it always stays on one line
const amountSizeClass = computed(() => {
	const len = amountStr.value.length
	if (len <= 5) return 'text-6xl'
	if (len <= 7) return 'text-5xl'
	if (len <= 9) return 'text-4xl'
	return 'text-3xl'
})

// Restartable shake when a key press is rejected
const isShaking = ref(false)
const reject = () => {
	isShaking.value = false
	requestAnimationFrame(() => (isShaking.value = true))
}

const pressKey = (key) => {
	if (key === '⌫') {
		amountStr.value = amountStr.value.length <= 1 ? '0' : amountStr.value.slice(0, -1)
		return
	}
	if (key === '.') {
		if (amountStr.value.includes('.')) return reject()
		amountStr.value += '.'
		return
	}
	const parts = amountStr.value.split('.')
	if (parts[1] !== undefined && parts[1].length >= 2) return reject()
	amountStr.value = amountStr.value === '0' ? key : amountStr.value + key
}

// ---------- Date chips ----------

const daysAgoStr = (n) => {
	const d = new Date()
	d.setDate(d.getDate() - n)
	return toInputDate(d)
}
const todayStr = daysAgoStr(0)
const yesterdayStr = daysAgoStr(1)

const isOtherDate = computed(
	() => selectedDateStr.value !== todayStr && selectedDateStr.value !== yesterdayStr,
)

const otherDateLabel = computed(() => {
	if (!isOtherDate.value) return 'Other'
	const [y, m, d] = selectedDateStr.value.split('-').map(Number)
	const date = new Date(y, m - 1, d)
	return date.toLocaleDateString(undefined, {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		...(y !== new Date().getFullYear() && { year: 'numeric' }),
	})
})

const onDatePicked = (e) => {
	// iOS "Reset" clears the input: keep the previous day instead
	if (!e.target.value) {
		e.target.value = selectedDateStr.value
		return
	}
	selectedDateStr.value = e.target.value
}

// ---------- Note ----------

const onNoteFocus = (e) => {
	// Wait for the iOS keyboard to finish opening, then keep the field in view
	setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300)
}

// Selected day, keeping the time of day from `base`
const dateWithTimeOf = (base) => {
	const [y, m, d] = selectedDateStr.value.split('-').map(Number)
	const date = new Date(base)
	date.setFullYear(y, m - 1, d)
	return date
}

const handleSave = async () => {
	if (!canSave.value || isSubmitting.value) return
	isSubmitting.value = true
	try {
		localStorage.setItem(LS_KEYS.LAST_CURRENCY, selectedCurrency.value)
		const data = {
			title: note.value.trim() || `${currencySymbol.value}${amountStr.value}`,
			amount: parseFloat(amountStr.value),
			currency: selectedCurrency.value,
			category: selectedCategory.value,
		}
		if (isEditing.value) {
			if (selectedDateStr.value !== initialDateStr) {
				data.createdAt = dateWithTimeOf(props.expense.createdAt)
			}
			await expensesStore.updateExpense(props.expense._id, data)
		} else {
			await expensesStore.addExpense({ ...data, createdAt: dateWithTimeOf(new Date()) })
		}
		emit('done')
	} catch {
		// toast shown by store
	} finally {
		isSubmitting.value = false
	}
}

const handleDelete = async () => {
	if (isDeleting.value) return
	isDeleting.value = true
	emit('done')
	try {
		await expensesStore.deleteExpense(props.expense._id)
	} catch {
		// toast shown by store
	} finally {
		isDeleting.value = false
	}
}
</script>

<template>
	<!-- Amount with currency picker -->
	<div class="flex items-center justify-center gap-3 px-5 pt-2 pb-1">
		<label
			class="currency-picker relative shrink-0 flex items-center gap-1 bg-zinc-800 text-white rounded-full pl-3 pr-6 py-1.5 border border-zinc-700 focus-within:border-sky-500 transition-colors"
		>
			<span class="text-base font-semibold">{{ currencySymbol }}</span>
			<span class="text-xs font-medium text-zinc-400">{{ selectedCurrency }}</span>
			<select
				v-model="selectedCurrency"
				aria-label="Currency"
				class="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
			>
				<option v-for="c in CURRENCIES" :key="c" :value="c">
					{{ c }}
				</option>
			</select>
		</label>
		<span
			data-testid="amount"
			class="font-bold text-white tabular-nums tracking-tight whitespace-nowrap min-w-0 transition-[font-size] duration-150"
			:class="[amountSizeClass, { shake: isShaking }]"
			@animationend="isShaking = false"
		>
			{{ amountStr }}
		</span>
	</div>

	<!-- Note -->
	<div class="mx-6 mb-3">
		<input
			v-model="note"
			type="text"
			placeholder="Add note"
			enterkeyhint="done"
			autocomplete="off"
			class="w-full bg-transparent text-center text-base text-zinc-200 placeholder:text-zinc-600 py-2 outline-none"
			@focus="onNoteFocus"
			@keydown.enter="$event.target.blur()"
		/>
	</div>

	<!-- Date chips -->
	<div class="flex gap-2 px-4 mb-2">
		<button
			v-for="chip in [
				{ label: 'Today', value: todayStr },
				{ label: 'Yesterday', value: yesterdayStr },
			]"
			:key="chip.label"
			:aria-pressed="selectedDateStr === chip.value"
			class="chip"
			:class="selectedDateStr === chip.value ? 'chip-on' : 'chip-off'"
			@click="selectedDateStr = chip.value"
		>
			{{ chip.label }}
		</button>
		<label
			data-testid="date-picker"
			:data-selected="isOtherDate"
			class="chip relative"
			:class="isOtherDate ? 'chip-on' : 'chip-off'"
		>
			<span aria-hidden="true">📅</span>
			<span>{{ otherDateLabel }}</span>
			<input
				:value="selectedDateStr"
				type="date"
				:max="todayStr"
				aria-label="Pick a date"
				class="absolute inset-0 w-full h-full opacity-0 cursor-pointer appearance-none [color-scheme:dark]"
				@change="onDatePicked"
			/>
		</label>
	</div>

	<!-- Category chips -->
	<div class="overflow-x-auto px-4 mb-3 scrollbar-hide">
		<div class="flex gap-2 w-max">
			<button
				v-for="cat in categoriesStore.categories"
				:key="cat._id"
				:aria-pressed="selectedCategory === cat._id"
				@click="selectedCategory = cat._id"
				class="chip"
				:class="selectedCategory === cat._id ? 'chip-on' : 'chip-off'"
			>
				<span>{{ cat.emoji }}</span>
				<span>{{ cat.name }}</span>
			</button>
		</div>
	</div>

	<!-- Numpad -->
	<div class="grid grid-cols-3 gap-2 px-4 mb-3">
		<button
			v-for="key in ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']"
			:key="key"
			:aria-label="key === '⌫' ? 'Backspace' : undefined"
			@click="pressKey(key)"
			class="bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 active:duration-0 text-white text-2xl font-light rounded-2xl h-14 flex items-center justify-center transition-colors duration-200 select-none touch-manipulation"
		>
			<template v-if="key === '⌫'">
				<BackspaceIcon class="w-6 h-6" />
			</template>
			<template v-else>{{ key }}</template>
		</button>
	</div>

	<!-- Actions -->
	<div class="sticky bottom-0 flex gap-2 px-4 pt-1 pb-4 bg-zinc-900">
		<AppButton
			v-if="isEditing"
			variant="danger"
			size="xl"
			rounded="2xl"
			:loading="isDeleting"
			aria-label="Delete expense"
			@click="handleDelete"
		>
			<TrashIcon class="size-6" />
		</AppButton>
		<AppButton
			variant="primary"
			:disabled="!canSave"
			:loading="isSubmitting"
			size="xl"
			rounded="2xl"
			class="flex-1"
			@click="handleSave"
		>
			<span :class="`${isSubmitting ? 'opacity-0 w-0' : ''}`">Save</span>
		</AppButton>
	</div>
</template>

<style scoped>
@reference "tailwindcss";

.chip {
	@apply flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors select-none touch-manipulation;
}
.chip-on {
	@apply bg-sky-600 text-white;
}
.chip-off {
	@apply bg-zinc-800 text-zinc-300 hover:bg-zinc-700 active:bg-zinc-600;
}

.currency-picker::after {
	content: '';
	position: absolute;
	right: 10px;
	top: 50%;
	width: 5px;
	height: 5px;
	border-right: 1.5px solid #a1a1aa;
	border-bottom: 1.5px solid #a1a1aa;
	transform: translateY(-70%) rotate(45deg);
	pointer-events: none;
}

.shake {
	animation: shake 0.3s ease-in-out;
}
@keyframes shake {
	0%,
	100% {
		transform: translateX(0);
	}
	20%,
	60% {
		transform: translateX(-6px);
	}
	40%,
	80% {
		transform: translateX(6px);
	}
}

.scrollbar-hide::-webkit-scrollbar {
	display: none;
}
.scrollbar-hide {
	-ms-overflow-style: none;
	scrollbar-width: none;
}
</style>
