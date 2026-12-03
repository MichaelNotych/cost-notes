<script setup>
import { onMounted, ref } from 'vue'
import { useCategoriesStore } from '@/stores/categories'
import CategoryItem from '@/components/CategoryItem.vue'
import CategorySheet from '@/components/CategorySheet.vue'
import AppButton from '@/components/atoms/AppButton.vue'
import SpinnerIcon from '@/components/icons/SpinnerIcon.vue'
import Card from '@/components/Card.vue'

const categoriesStore = useCategoriesStore()
const categorySheet = ref(null)

onMounted(async () => {
	if (categoriesStore.categories.length === 0) {
		await categoriesStore.fetchCategories()
	}
})
</script>

<template>
	<div class="space-y-4">
		<div v-if="categoriesStore.loading" class="h-30 flex items-center justify-center">
			<SpinnerIcon />
		</div>
		<template v-else>
			<!-- Existing Categories -->
			<h1 class="text-2xl font-bold mb-4">Categories</h1>
			<Card class="space-y-2">
				<CategoryItem
					v-for="category in categoriesStore.categories"
					:key="category._id"
					:category="category"
					@edit="categorySheet.openEdit(category)"
				/>
			</Card>

			<AppButton variant="secondary" class="w-full" @click="categorySheet.openNew()">
				Create category
			</AppButton>
		</template>

		<CategorySheet ref="categorySheet" />
	</div>
</template>
