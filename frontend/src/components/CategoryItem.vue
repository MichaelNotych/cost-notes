<script setup>
import GripIcon from '@/components/icons/GripIcon.vue'
import PencilIcon from '@/components/icons/PencilIcon.vue'

defineProps({
	category: {
		type: Object,
		required: true,
	},
})

const emit = defineEmits(['edit', 'drag-start', 'move'])

/** Arrow keys on the handle move the category one place up or down */
function onHandleKeydown(event) {
	if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
		event.preventDefault()
		emit('move', event.key === 'ArrowUp' ? -1 : 1)
	}
}
</script>

<template>
	<div class="flex items-center gap-3">
		<button
			type="button"
			class="p-1 text-gray-400 cursor-grab active:cursor-grabbing touch-none outline-none focus-visible:text-sky-400"
			:aria-label="`Reorder ${category.name}`"
			@pointerdown="emit('drag-start', $event)"
			@keydown="onHandleKeydown"
		>
			<GripIcon />
		</button>
		<div class="text-center text-2xl">{{ category.emoji }}</div>
		<div class="flex-1 text-lg font-medium text-gray-100">{{ category.name }}</div>
		<button
			type="button"
			class="p-1 text-gray-400 hover:text-gray-100 transition-colors outline-none focus-visible:text-sky-400"
			aria-label="Edit category"
			@click="emit('edit')"
		>
			<PencilIcon size="4" />
		</button>
	</div>
</template>
