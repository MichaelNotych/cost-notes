<script setup>
import { ref } from 'vue'
import BottomSheet from './BottomSheet.vue'
import ManualExpenseForm from './ManualExpenseForm.vue'
import { toast } from '@/plugins/toast'

const isOpen = ref(false)
const expense = ref(null)
const initialDate = ref('')
// Re-keys the form so every open starts fresh
const openCount = ref(0)

const toInputDate = (d) => {
	const y = d.getFullYear()
	const m = String(d.getMonth() + 1).padStart(2, '0')
	const day = String(d.getDate()).padStart(2, '0')
	return `${y}-${m}-${day}`
}

const show = () => {
	openCount.value++
	isOpen.value = true
}

// New expense, optionally on a given day (today by default)
const openNew = (date) => {
	const d = date ? new Date(date) : new Date()
	expense.value = null
	initialDate.value = toInputDate(isNaN(d.getTime()) ? new Date() : d)
	show()
}

const openEdit = (value) => {
	if (value.pending) {
		toast.info('This expense will be editable once it syncs')
		return
	}
	expense.value = value
	show()
}

const close = () => {
	isOpen.value = false
}

defineExpose({ openNew, openEdit })
</script>

<template>
	<BottomSheet v-model="isOpen" :title="expense ? 'Edit expense' : 'New expense'">
		<ManualExpenseForm
			:key="openCount"
			:expense="expense"
			:initial-date="initialDate"
			@done="close"
		/>
	</BottomSheet>
</template>
