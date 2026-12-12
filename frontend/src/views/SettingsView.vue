<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useDragReorder } from '@/composables/useDragReorder'
import CategoryItem from '@/components/CategoryItem.vue'
import CategorySheet from '@/components/CategorySheet.vue'
import AppButton from '@/components/atoms/AppButton.vue'
import SpinnerIcon from '@/components/icons/SpinnerIcon.vue'
import Card from '@/components/Card.vue'

const router = useRouter()
const authStore = useAuthStore()
const categoriesStore = useCategoriesStore()
const loggingOut = ref(false)

async function logout() {
	if (!confirm('Log out? Expenses not synced yet will be lost.')) return
	loggingOut.value = true
	try {
		await authStore.logout()
		await router.replace({ name: 'AuthView' })
	} finally {
		loggingOut.value = false
	}
}
const categorySheet = ref(null)

/** Moves the category at `from` to `to` and saves the new order */
function moveCategory(from, to) {
	const ids = categoriesStore.categories.map((c) => c._id)
	if (to < 0 || to >= ids.length || from === to) return
	const [id] = ids.splice(from, 1)
	ids.splice(to, 0, id)
	categoriesStore.reorderCategories(ids)
}

const { dragIndex, setRowRef, start, rowStyle } = useDragReorder({ onReorder: moveCategory })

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
			<div v-if="categoriesStore.categories.length" class="space-y-2 select-none">
				<div
					v-for="(category, index) in categoriesStore.categories"
					:key="category._id"
					:ref="setRowRef(index)"
					:style="rowStyle(index)"
				>
					<Card
						class="transition-shadow"
						:class="dragIndex === index ? 'bg-zinc-800! shadow-xl ring-1 ring-zinc-600/50' : ''"
					>
						<CategoryItem
							:category="category"
							@edit="categorySheet.openEdit(category)"
							@drag-start="start(index, $event)"
							@move="moveCategory(index, index + $event)"
						/>
					</Card>
				</div>
			</div>

			<AppButton variant="secondary" class="w-full" @click="categorySheet.openNew()">
				Create category
			</AppButton>

			<!-- Account -->
			<h2 class="text-2xl font-bold pt-4 mb-4">Account</h2>
			<Card class="flex items-center justify-between gap-3 px-4">
				<span class="text-gray-400">Email</span>
				<span class="text-gray-100 font-medium truncate">{{ authStore.user?.email }}</span>
			</Card>
			<AppButton variant="danger" class="w-full" :loading="loggingOut" @click="logout">
				Log out
			</AppButton>
		</template>

		<CategorySheet ref="categorySheet" />
	</div>
</template>
