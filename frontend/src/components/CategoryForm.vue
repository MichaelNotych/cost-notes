<script setup>
import { ref } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import * as z from 'zod'
import { useCategoriesStore } from '@/stores/categories'
import AppButton from '@/components/atoms/AppButton.vue'
import AppForm from '@/components/AppForm.vue'
import TrashIcon from '@/components/icons/TrashIcon.vue'

const props = defineProps({
	// When provided, the form edits this category instead of creating a new one
	category: { type: Object, default: null },
})
const emit = defineEmits(['done'])

const categoriesStore = useCategoriesStore()
const isDeleting = ref(false)

const categorySchema = toTypedSchema(
	z.object({
		emoji: z.string().min(1, 'Emoji is required'),
		name: z.string().min(1, 'Name is required'),
	}),
)

const fields = [
	{
		name: 'emoji',
		placeholder: '🏷️',
		width: '60px',
		class: 'text-center',
	},
	{
		name: 'name',
		placeholder: 'Category name',
		width: '1fr',
	},
]

const initialValues = props.category
	? { emoji: props.category.emoji, name: props.category.name }
	: undefined

const handleSave = async (values) => {
	try {
		if (props.category) {
			await categoriesStore.updateCategory(props.category._id, values)
		} else {
			await categoriesStore.addCategory(values)
		}
		emit('done')
	} catch {
		// toast shown by store
	}
}

const handleDelete = async () => {
	if (!confirm('Are you sure?')) return
	isDeleting.value = true
	try {
		await categoriesStore.deleteCategory(props.category._id)
		emit('done')
	} catch {
		// toast shown by store
	} finally {
		isDeleting.value = false
	}
}
</script>

<template>
	<AppForm
		:fields="fields"
		:schema="categorySchema"
		:initial-values="initialValues"
		:on-submit="handleSave"
		class="px-4 pt-2 pb-4"
	>
		<template #actions="{ isSubmitting }">
			<div class="flex gap-2">
				<AppButton
					v-if="category"
					variant="danger"
					rounded="2xl"
					aria-label="Delete category"
					:loading="isDeleting"
					:disabled="isSubmitting"
					@click="handleDelete"
				>
					<TrashIcon class="size-5" />
				</AppButton>
				<AppButton
					type="submit"
					variant="primary"
					rounded="2xl"
					class="flex-1"
					:loading="isSubmitting"
					:disabled="isDeleting"
				>
					{{ category ? 'Save' : 'Create' }}
				</AppButton>
			</div>
		</template>
	</AppForm>
</template>
