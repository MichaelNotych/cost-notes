<script setup>
import { ref } from 'vue'
import BottomSheet from './BottomSheet.vue'
import CategoryForm from './CategoryForm.vue'

const isOpen = ref(false)
const category = ref(null)
// Re-keys the form so every open starts fresh
const openCount = ref(0)

const show = (value) => {
	category.value = value
	openCount.value++
	isOpen.value = true
}

const openNew = () => show(null)
const openEdit = (value) => show(value)

const close = () => {
	isOpen.value = false
}

defineExpose({ openNew, openEdit })
</script>

<template>
	<BottomSheet v-model="isOpen" :title="category ? 'Edit category' : 'New category'">
		<CategoryForm :key="openCount" :category="category" @done="close" />
	</BottomSheet>
</template>
