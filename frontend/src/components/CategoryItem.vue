<script setup>
import AppButton from '@/components/atoms/AppButton.vue'
import PencilIcon from '@/components/icons/PencilIcon.vue'

defineProps({
	category: {
		type: Object,
		required: true,
	},
})

defineEmits(['edit'])
</script>

<template>
	<div class="pb-2 border-b border-zinc-700/30 last:border-b-0 last:pb-0">
		<div class="flex items-center gap-4 py-1 px-2">
			<div class="text-center text-2xl">{{ category.emoji }}</div>
			<div class="flex-1 text-lg font-medium text-gray-100">{{ category.name }}</div>
			<AppButton
				variant="secondary"
				size="icon"
				rounded="full"
				aria-label="Edit category"
				@click="$emit('edit')"
			>
				<PencilIcon />
			</AppButton>
		</div>
	</div>
</template>
